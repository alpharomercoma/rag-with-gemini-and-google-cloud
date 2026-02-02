/**
 * Shared test runner for RAG pipelines
 * Works with both basic RAG and Agentic RAG
 */

import type { SearchResult } from './types.js';
import type { AgentState } from './agentic-rag.js';
import { Logger, formatSources, formatDuration } from './logger.js';
import { sampleDocuments, testQuestions, negativeTestQuestions } from './sample-data.js';

/** Unified query result interface */
export interface QueryResult {
  answer: string;
  sources: SearchResult[];
  // Optional agentic-specific fields
  state?: AgentState;
}

/** Interface for any RAG implementation */
export interface RAGInterface {
  query(question: string): Promise<QueryResult>;
}

/** Interface for RAG that can ingest documents */
export interface IngestableRAG {
  ingest(documents: Array<{ id: string; title: string; content: string }>): Promise<number>;
}

/** Test configuration */
export interface TestConfig {
  positiveCount?: number;
  negativeCount?: number;
  complexQueries?: string[];
  verbose?: boolean;
  showAgentDetails?: boolean;
}

const DEFAULT_TEST_CONFIG: Required<TestConfig> = {
  positiveCount: 3,
  negativeCount: 2,
  complexQueries: [],
  verbose: true,
  showAgentDetails: true,
};

/** Single test result */
export interface TestResult {
  question: string;
  answer: string;
  sources: SearchResult[];
  duration: number;
  isPositiveTest: boolean;
  // Agentic-specific metrics
  retrievalCount?: number;
  rewriteCount?: number;
  isGrounded?: boolean;
  queryEvolution?: { original: string; rewritten?: string };
}

/** Full test run results */
export interface TestRunResults {
  ragType: string;
  totalTests: number;
  totalDuration: number;
  results: TestResult[];
}

export class TestRunner {
  private logger: Logger;
  private config: Required<TestConfig>;

  constructor(config: TestConfig = {}) {
    this.config = { ...DEFAULT_TEST_CONFIG, ...config };
    this.logger = new Logger({ verbose: this.config.verbose });
  }

  /**
   * Run the full test suite on a RAG implementation
   */
  async run(
    rag: RAGInterface,
    ragType: string,
    options?: { ingestRag?: IngestableRAG; skipIngest?: boolean }
  ): Promise<TestRunResults> {
    const results: TestResult[] = [];
    const startTime = Date.now();

    this.logger.section(`${ragType} Test Suite`);

    // Handle ingestion if needed
    if (options?.ingestRag && !options.skipIngest) {
      this.logger.always('\nIngesting documents...');
      const count = await options.ingestRag.ingest(sampleDocuments);
      this.logger.always(`  Ingested ${count} chunks`);
    }

    // Select test questions
    const positiveQuestions = this.selectQuestions(testQuestions, this.config.positiveCount);
    const negativeQuestions = this.selectQuestions(negativeTestQuestions, this.config.negativeCount);

    // Run positive tests
    this.logger.section('Positive Tests (Should Find Answers)');
    for (const question of positiveQuestions) {
      const result = await this.runSingleTest(rag, question, true);
      results.push(result);
      this.logResult(result);
    }

    // Run negative tests
    this.logger.section('Negative Tests (Should Say "I Don\'t Know")');
    for (const question of negativeQuestions) {
      const result = await this.runSingleTest(rag, question, false);
      results.push(result);
      this.logResult(result);
    }

    // Run complex queries if provided
    if (this.config.complexQueries.length > 0) {
      this.logger.section('Complex Queries (Testing Query Handling)');
      for (const question of this.config.complexQueries) {
        const result = await this.runSingleTest(rag, question, true);
        results.push(result);
        this.logResult(result, true);
      }
    }

    const totalDuration = Date.now() - startTime;

    // Summary
    this.logger.section('Summary');
    this.logger.always(`Total tests: ${results.length}`);
    this.logger.always(`Total duration: ${formatDuration(totalDuration)}`);
    this.logger.always(`Average per query: ${formatDuration(Math.round(totalDuration / results.length))}`);

    return {
      ragType,
      totalTests: results.length,
      totalDuration,
      results,
    };
  }

  /**
   * Run a single test
   */
  private async runSingleTest(
    rag: RAGInterface,
    question: string,
    isPositiveTest: boolean
  ): Promise<TestResult> {
    this.logger.divider();
    const startTime = Date.now();

    const result = await rag.query(question);
    const duration = Date.now() - startTime;

    const testResult: TestResult = {
      question,
      answer: result.answer,
      sources: result.sources,
      duration,
      isPositiveTest,
    };

    // Add agentic-specific details if available
    if (result.state) {
      testResult.retrievalCount = result.state.retrievalCount;
      testResult.rewriteCount = result.state.rewriteCount;
      testResult.isGrounded = result.state.isGrounded;
      testResult.queryEvolution = {
        original: result.state.originalQuery,
        rewritten: result.state.currentQuery !== result.state.originalQuery
          ? result.state.currentQuery
          : undefined,
      };
    }

    return testResult;
  }

  /**
   * Log a test result
   */
  private logResult(result: TestResult, showQueryEvolution = false): void {
    this.logger.blank();
    this.logger.always(`Q: ${result.question}`);
    this.logger.always(`A: ${result.answer}`);
    this.logger.always(`Sources: ${formatSources(result.sources)}`);
    this.logger.always(`Duration: ${formatDuration(result.duration)}`);

    // Show agentic details if available and configured
    if (this.config.showAgentDetails && result.retrievalCount !== undefined) {
      this.logger.always(`Retrieval attempts: ${result.retrievalCount}`);
      this.logger.always(`Query rewrites: ${result.rewriteCount}`);
      if (result.isGrounded !== undefined) {
        this.logger.always(`Grounded: ${result.isGrounded ? 'Yes' : 'Possibly not'}`);
      }
    }

    // Show query evolution for complex queries
    if (showQueryEvolution && result.queryEvolution) {
      this.logger.blank();
      this.logger.always('Query Evolution:');
      this.logger.always(`  Original: "${result.queryEvolution.original}"`);
      if (result.queryEvolution.rewritten) {
        this.logger.always(`  Rewritten: "${result.queryEvolution.rewritten}"`);
      }
    }

    this.logger.blank();
  }

  /**
   * Select a random subset of questions
   */
  private selectQuestions(questions: string[], count: number): string[] {
    const shuffled = [...questions].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }
}

/**
 * Run a comparison between two RAG implementations
 */
export async function runComparison(
  basicRag: RAGInterface,
  agenticRag: RAGInterface,
  config: TestConfig = {}
): Promise<{ basic: TestRunResults; agentic: TestRunResults }> {
  const runner = new TestRunner({ ...config, showAgentDetails: false });
  const agenticRunner = new TestRunner({ ...config, showAgentDetails: true });

  console.log('\n' + '='.repeat(70));
  console.log('         COMPARISON: Basic RAG vs Agentic RAG');
  console.log('='.repeat(70));

  const basicResults = await runner.run(basicRag, 'Basic RAG');
  const agenticResults = await agenticRunner.run(agenticRag, 'Agentic RAG');

  // Print comparison summary
  console.log('\n' + '='.repeat(70));
  console.log('COMPARISON SUMMARY');
  console.log('='.repeat(70));
  console.log(`\nBasic RAG:`);
  console.log(`  Total duration: ${formatDuration(basicResults.totalDuration)}`);
  console.log(`  Avg per query: ${formatDuration(Math.round(basicResults.totalDuration / basicResults.totalTests))}`);
  console.log(`\nAgentic RAG:`);
  console.log(`  Total duration: ${formatDuration(agenticResults.totalDuration)}`);
  console.log(`  Avg per query: ${formatDuration(Math.round(agenticResults.totalDuration / agenticResults.totalTests))}`);

  const groundedCount = agenticResults.results.filter((r) => r.isGrounded).length;
  console.log(`  Grounded answers: ${groundedCount}/${agenticResults.totalTests}`);

  const rewriteCount = agenticResults.results.filter((r) => (r.rewriteCount ?? 0) > 0).length;
  if (rewriteCount > 0) {
    console.log(`  Queries rewritten: ${rewriteCount}/${agenticResults.totalTests}`);
  }

  console.log('='.repeat(70) + '\n');

  return { basic: basicResults, agentic: agenticResults };
}

/** Create a test runner with default config */
export function createTestRunner(config?: TestConfig): TestRunner {
  return new TestRunner(config);
}
