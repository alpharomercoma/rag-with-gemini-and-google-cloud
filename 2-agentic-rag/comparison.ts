/**
 * Comparison: Basic RAG vs Agentic RAG
 *
 * This demo shows the difference between:
 * - Basic RAG: Simple retrieve → generate pipeline
 * - Agentic RAG: Self-correcting pipeline with routing, grading, and hallucination checking
 */

import 'dotenv/config';
import { PgVectorStore, RAG, AgenticRAG, runComparison } from '../lib/index.js';
import { sampleDocuments } from '../lib/sample-data.js';

async function main() {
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

    // Create both RAG instances
    const basicRag = new RAG(store);
    const agenticRag = new AgenticRAG(store, {
      maxRetries: 2,
      minRelevantDocs: 1,
      topK: 5,
      verbose: false, // Disable verbose for cleaner comparison output
    });

    // Check if we need to ingest
    const existingCount = await store.count();
    if (existingCount === 0) {
      console.log('Ingesting documents...');
      await basicRag.ingest(sampleDocuments);
    } else {
      console.log(`Using existing ${existingCount} chunks in database`);
    }

    // Run comparison using shared test runner
    await runComparison(basicRag, agenticRag, {
      positiveCount: 3,
      negativeCount: 2,
      complexQueries: [
        "tell me about that security product from the startup",
        "how does that pangolin thing make sounds",
      ],
      verbose: true,
    });

    console.log(`Total chunks in database: ${await store.count()}`);
  } finally {
    await store.close();
  }
}

main().catch(console.error);
