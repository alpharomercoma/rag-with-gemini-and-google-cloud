/**
 * RAG with Cloud SQL + pgvector
 */

import 'dotenv/config';
import { PgVectorStore, RAG, createTestRunner } from '../lib/index.js';

async function main() {
  console.log('\n=== RAG with Cloud SQL + pgvector ===\n');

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

    const rag = new RAG(store);
    const runner = createTestRunner({
      positiveCount: 3,
      negativeCount: 2,
      verbose: true,
      showAgentDetails: false,
    });

    await runner.run(rag, 'Basic RAG (Cloud SQL)', {
      ingestRag: rag,
      skipIngest: false,
    });

    console.log(`Total chunks: ${await store.count()}`);
  } finally {
    await store.close();
  }
}

main().catch(console.error);
