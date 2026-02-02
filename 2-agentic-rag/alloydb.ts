/**
 * Agentic RAG with AlloyDB + pgvector
 *
 * Demonstrates the self-correcting agentic RAG pipeline with:
 * - Intelligent query routing
 * - Query rewriting for better retrieval
 * - Document relevance grading
 * - Hallucination checking
 */

import 'dotenv/config';
import { PgVectorStore, RAG, AgenticRAG, createTestRunner } from '../lib/index.js';

async function main() {
  console.log('\n=== Agentic RAG with AlloyDB + pgvector ===\n');

  const store = new PgVectorStore(
    {
      host: process.env.ALLOYDB_HOST ?? '127.0.0.1',
      port: parseInt(process.env.ALLOYDB_PORT ?? '5432'),
      database: process.env.ALLOYDB_DATABASE ?? 'postgres',
      user: process.env.ALLOYDB_USER ?? 'rag_user',
      password: process.env.ALLOYDB_PASSWORD ?? '',
      ssl: true,
    },
    'embeddings_alloydb'
  );

  try {
    console.log('Initializing database...');
    await store.init();

    // Create basic RAG for ingestion
    const basicRag = new RAG(store);

    // Create Agentic RAG with verbose output
    const agenticRag = new AgenticRAG(store, {
      maxRetries: 2,
      minRelevantDocs: 1,
      topK: 5,
      verbose: true,
    });

    // Check if we need to ingest
    const existingCount = await store.count();
    const skipIngest = existingCount > 0;
    if (skipIngest) {
      console.log(`Using existing ${existingCount} chunks in database`);
    }

    // Run tests using shared test runner
    const runner = createTestRunner({
      positiveCount: 3,
      negativeCount: 2,
      complexQueries: ["what's that sleep research about optimal rest duration"],
      verbose: true,
      showAgentDetails: true,
    });

    await runner.run(agenticRag, 'Agentic RAG (AlloyDB)', {
      ingestRag: basicRag,
      skipIngest,
    });

    console.log(`Total chunks in database: ${await store.count()}`);
  } finally {
    await store.close();
  }
}

main().catch(console.error);
