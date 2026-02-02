/**
 * Agentic RAG with Cloud SQL + pgvector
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
  console.log('\n=== Agentic RAG with Cloud SQL + pgvector ===\n');

  const store = new PgVectorStore({
    host: process.env.CLOUD_SQL_HOST ?? '127.0.0.1',
    port: parseInt(process.env.CLOUD_SQL_PORT ?? '5432'),
    database: process.env.CLOUD_SQL_DATABASE ?? 'rag_embeddings',
    user: process.env.CLOUD_SQL_USER ?? 'rag_user',
    password: process.env.CLOUD_SQL_PASSWORD ?? '',
    ssl: true,
  });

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
      complexQueries: ["tell me about that tech company with the quantum stuff"],
      verbose: true,
      showAgentDetails: true,
    });

    await runner.run(agenticRag, 'Agentic RAG (Cloud SQL)', {
      ingestRag: basicRag,
      skipIngest,
    });

    console.log(`Total chunks in database: ${await store.count()}`);
  } finally {
    await store.close();
  }
}

main().catch(console.error);
