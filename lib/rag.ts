/**
 * Simple RAG pipeline
 */

import type { Document, Chunk, SearchResult } from './types.js';
import { chunkDocuments } from './chunker.js';
import { embed, embedBatch, answerWithContext } from './gemini.js';

export interface VectorStore {
  insert(chunks: Chunk[]): Promise<void>;
  search(embedding: number[], limit?: number): Promise<SearchResult[]>;
}

export class RAG {
  private store: VectorStore;

  constructor(store: VectorStore) {
    this.store = store;
  }

  /**
   * Ingest documents: chunk, embed, and store
   */
  async ingest(documents: Document[]): Promise<number> {
    // Chunk documents
    const chunks = chunkDocuments(documents);
    console.log(`  Created ${chunks.length} chunks`);

    // Generate embeddings
    console.log('  Generating embeddings...');
    const embeddings = await embedBatch(chunks.map((c) => c.content));

    // Attach embeddings to chunks
    const embeddedChunks = chunks.map((chunk, i) => ({
      ...chunk,
      embedding: embeddings[i],
    }));

    // Store
    await this.store.insert(embeddedChunks);
    console.log(`  Stored ${embeddedChunks.length} chunks`);

    return embeddedChunks.length;
  }

  /**
   * Query: retrieve relevant chunks and generate answer
   */
  async query(question: string, topK = 3): Promise<{ answer: string; sources: SearchResult[] }> {
    // Embed question
    const queryEmbedding = await embed(question);

    // Search
    const results = await this.store.search(queryEmbedding, topK);

    if (results.length === 0) {
      return {
        answer: "I couldn't find relevant information.",
        sources: [],
      };
    }

    // Generate answer
    const context = results.map((r) => r.chunk.content);
    const answer = await answerWithContext(question, context);

    return { answer, sources: results };
  }
}
