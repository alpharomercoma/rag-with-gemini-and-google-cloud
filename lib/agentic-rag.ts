/**
 * Agentic RAG - A self-correcting RAG pipeline with intelligent routing,
 * query rewriting, document grading, and hallucination checking.
 */

import type { SearchResult } from './types.js';
import { embed, generate } from './gemini.js';
import type { VectorStore } from './rag.js';
import { Logger } from './logger.js';

// Agent state for tracking the query resolution process
export interface AgentState {
  originalQuery: string;
  currentQuery: string;
  retrievedDocs: SearchResult[];
  relevantDocs: SearchResult[];
  rewriteCount: number;
  retrievalCount: number;
  answer: string | null;
  isGrounded: boolean;
  reasoning: string[];
}

// Configuration for the agentic RAG
export interface AgenticRAGConfig {
  maxRetries?: number;
  minRelevantDocs?: number;
  topK?: number;
  verbose?: boolean;
}

const DEFAULT_CONFIG: Required<AgenticRAGConfig> = {
  maxRetries: 2,
  minRelevantDocs: 1,
  topK: 5,
  verbose: true,
};

export class AgenticRAG {
  private store: VectorStore;
  private config: Required<AgenticRAGConfig>;
  private logger: Logger;

  constructor(store: VectorStore, config: AgenticRAGConfig = {}) {
    this.store = store;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.logger = new Logger({ verbose: this.config.verbose });
  }

  /**
   * Main entry point - processes a query through the agentic pipeline
   */
  async query(question: string): Promise<{
    answer: string;
    sources: SearchResult[];
    state: AgentState;
  }> {
    const state: AgentState = {
      originalQuery: question,
      currentQuery: question,
      retrievedDocs: [],
      relevantDocs: [],
      rewriteCount: 0,
      retrievalCount: 0,
      answer: null,
      isGrounded: false,
      reasoning: [],
    };

    this.log(state, `\n🤖 Agent starting with query: "${question}"`);

    // Step 1: Route the query
    const needsRetrieval = await this.routeQuery(state);

    if (!needsRetrieval) {
      state.answer = "I can only answer questions based on the information in my knowledge base. Please ask a question related to the available documents.";
      state.reasoning.push('Query routed to direct response (not related to knowledge base)');
      return { answer: state.answer, sources: [], state };
    }

    // Step 2: Retrieval loop with self-correction
    while (state.retrievalCount <= this.config.maxRetries) {
      // Retrieve documents
      await this.retrieve(state);

      // Grade documents for relevance
      await this.gradeDocuments(state);

      // Check if we have enough relevant documents
      if (state.relevantDocs.length >= this.config.minRelevantDocs) {
        this.log(state, `✅ Found ${state.relevantDocs.length} relevant documents`);
        break;
      }

      // If not enough relevant docs, try rewriting the query
      if (state.rewriteCount < this.config.maxRetries) {
        this.log(state, `⚠️ Only ${state.relevantDocs.length} relevant docs found, rewriting query...`);
        await this.rewriteQuery(state);
      } else {
        this.log(state, `⚠️ Max rewrites reached, proceeding with available docs`);
        break;
      }
    }

    // Step 3: Generate answer
    if (state.relevantDocs.length === 0) {
      state.answer = "I couldn't find relevant information in the knowledge base to answer your question.";
      state.reasoning.push('No relevant documents found after retrieval attempts');
    } else {
      await this.generateAnswer(state);

      // Step 4: Check for hallucination
      await this.checkHallucination(state);

      if (!state.isGrounded) {
        this.log(state, '⚠️ Answer may not be fully grounded, adding caveat');
        state.answer = `Based on the available information: ${state.answer}`;
      }
    }

    this.log(state, `\n📝 Final answer: ${state.answer?.substring(0, 100)}...`);

    return {
      answer: state.answer!,
      sources: state.relevantDocs,
      state,
    };
  }

  /**
   * Route query - Determines if the query needs retrieval or can be answered directly
   */
  private async routeQuery(state: AgentState): Promise<boolean> {
    const prompt = `You are a query router. Analyze the following query and determine if it requires searching a knowledge base for specific information.

Query: "${state.currentQuery}"

Respond with ONLY one word:
- "RETRIEVE" if the query asks for specific facts, data, or information that would be in a knowledge base
- "DIRECT" if the query is a general greeting, meta-question about capabilities, or doesn't need factual lookup

Response:`;

    const response = await generate(prompt);
    const decision = response.trim().toUpperCase();

    const needsRetrieval = decision.includes('RETRIEVE');
    state.reasoning.push(`Router decision: ${needsRetrieval ? 'RETRIEVE' : 'DIRECT'}`);
    this.log(state, `🔀 Router: ${needsRetrieval ? 'Needs retrieval' : 'Direct response'}`);

    return needsRetrieval;
  }

  /**
   * Retrieve documents from the vector store
   */
  private async retrieve(state: AgentState): Promise<void> {
    state.retrievalCount++;
    this.log(state, `🔍 Retrieval attempt ${state.retrievalCount}: "${state.currentQuery}"`);

    const queryEmbedding = await embed(state.currentQuery);
    const results = await this.store.search(queryEmbedding, this.config.topK);

    state.retrievedDocs = results;
    state.reasoning.push(`Retrieved ${results.length} documents for query: "${state.currentQuery}"`);
  }

  /**
   * Grade documents for relevance to the query
   */
  private async gradeDocuments(state: AgentState): Promise<void> {
    this.log(state, `📊 Grading ${state.retrievedDocs.length} documents for relevance...`);

    const relevantDocs: SearchResult[] = [];

    for (const doc of state.retrievedDocs) {
      const prompt = `You are a document relevance grader. Determine if the following document contains information relevant to answering the query.

Query: "${state.currentQuery}"

Document content:
"""
${doc.chunk.content}
"""

Respond with ONLY one word:
- "RELEVANT" if the document contains information that helps answer the query
- "NOT_RELEVANT" if the document is off-topic or doesn't help

Response:`;

      const response = await generate(prompt);
      const isRelevant = response.trim().toUpperCase().includes('RELEVANT') &&
                         !response.trim().toUpperCase().includes('NOT_RELEVANT');

      // Industry standard: LLM grader is the sole decision maker (no score threshold fallback)
      if (isRelevant) {
        relevantDocs.push(doc);
        this.log(state, `  ✓ Relevant: ${doc.chunk.documentId} (score: ${(doc.score * 100).toFixed(1)}%)`);
      } else {
        this.log(state, `  ✗ Not relevant: ${doc.chunk.documentId} (score: ${(doc.score * 100).toFixed(1)}%)`);
      }
    }

    state.relevantDocs = relevantDocs;
    state.reasoning.push(`Graded: ${relevantDocs.length}/${state.retrievedDocs.length} documents marked as relevant`);
  }

  /**
   * Rewrite the query for better retrieval
   */
  private async rewriteQuery(state: AgentState): Promise<void> {
    state.rewriteCount++;

    const prompt = `You are a query rewriter. The original query did not retrieve relevant documents. Rewrite it to be more specific and searchable.

Original query: "${state.originalQuery}"
Current query: "${state.currentQuery}"
Attempt: ${state.rewriteCount}

Guidelines:
- Make the query more specific and focused
- Use different keywords or phrasing
- If the query is vague, add relevant context
- Keep it concise but informative

Rewritten query (respond with ONLY the new query, no explanation):`;

    const response = await generate(prompt);
    const newQuery = response.trim().replace(/^["']|["']$/g, ''); // Remove quotes if present

    state.currentQuery = newQuery;
    state.reasoning.push(`Query rewrite ${state.rewriteCount}: "${newQuery}"`);
    this.log(state, `✏️ Query rewritten to: "${newQuery}"`);
  }

  /**
   * Generate an answer from the relevant documents
   */
  private async generateAnswer(state: AgentState): Promise<void> {
    this.log(state, `💭 Generating answer from ${state.relevantDocs.length} relevant documents...`);

    const context = state.relevantDocs.map((r, i) => `[${i + 1}] ${r.chunk.content}`).join('\n\n');

    const prompt = `You are a helpful assistant. Answer the question based ONLY on the provided context.
If the context doesn't contain enough information to fully answer the question, say so clearly.
Do not make up information that isn't in the context.

Context:
${context}

Question: ${state.originalQuery}

Answer:`;

    state.answer = await generate(prompt);
    state.reasoning.push(`Generated answer from ${state.relevantDocs.length} documents`);
  }

  /**
   * Check if the generated answer is grounded in the source documents
   */
  private async checkHallucination(state: AgentState): Promise<void> {
    this.log(state, `🔎 Checking answer for hallucination...`);

    const context = state.relevantDocs.map((r) => r.chunk.content).join('\n\n');

    const prompt = `You are a fact-checker. Determine if the answer is fully supported by the source documents.

Source documents:
"""
${context}
"""

Answer to check:
"""
${state.answer}
"""

Is every claim in the answer supported by the source documents?
Respond with ONLY one word:
- "GROUNDED" if all claims are supported by the sources
- "HALLUCINATED" if the answer contains information not in the sources

Response:`;

    const response = await generate(prompt);
    state.isGrounded = response.trim().toUpperCase().includes('GROUNDED');
    state.reasoning.push(`Hallucination check: ${state.isGrounded ? 'GROUNDED' : 'POTENTIALLY HALLUCINATED'}`);
    this.log(state, `  ${state.isGrounded ? '✅ Answer is grounded' : '⚠️ Possible hallucination detected'}`);
  }

  /**
   * Log message if verbose mode is enabled
   */
  private log(_state: AgentState, message: string): void {
    this.logger.log(message);
  }
}

/**
 * Create an agentic RAG instance with the given vector store
 */
export function createAgenticRAG(store: VectorStore, config?: AgenticRAGConfig): AgenticRAG {
  return new AgenticRAG(store, config);
}
