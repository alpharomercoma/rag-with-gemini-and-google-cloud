/**
 * RAG with AlloyDB + pgvector
 */

import 'dotenv/config';
import { PgVectorStore, RAG, createTestRunner } from '../lib/index.js';

async function main() {
  console.log('\n=== RAG with AlloyDB + pgvector ===\n');

  const store = new PgVectorStore(
    {
      host: process.env.ALLOYDB_HOST ?? '',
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

    const rag = new RAG(store);
    const runner = createTestRunner({
      positiveCount: 3,
      negativeCount: 2,
      verbose: true,
      showAgentDetails: false,
    });

    await runner.run(rag, 'Basic RAG (AlloyDB)', {
      ingestRag: rag,
      skipIngest: false,
    });

    console.log(`Total chunks: ${await store.count()}`);
  } finally {
    await store.close();
  }
}

main().catch(console.error);
