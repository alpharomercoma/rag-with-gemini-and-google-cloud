/**
 * RAG with Cloud SQL + pgvector
 */

import 'dotenv/config';
import { PgVectorStore, RAG } from '../lib/index.js';
import { sampleDocuments, testQuestions, negativeTestQuestions } from '../lib/sample-data.js';

async function main() {
  console.log('\n=== RAG with Cloud SQL + pgvector ===\n');

  // Create store
  const store = new PgVectorStore({
    host: process.env.CLOUD_SQL_HOST ?? '127.0.0.1',
    port: parseInt(process.env.CLOUD_SQL_PORT ?? '5432'),
    database: process.env.CLOUD_SQL_DATABASE ?? 'rag_embeddings',
    user: process.env.CLOUD_SQL_USER ?? 'rag_user',
    password: process.env.CLOUD_SQL_PASSWORD ?? '',
    ssl: true,
  });

  try {
    // Initialize
    console.log('Initializing database...');
    await store.init();

    // Create RAG
    const rag = new RAG(store);

    // Ingest
    console.log('\nIngesting documents...');
    await rag.ingest(sampleDocuments);

    // Query with random subset of test questions (fictional data the model can't know)
    const shuffledPositive = [...testQuestions].sort(() => Math.random() - 0.5);
    const shuffledNegative = [...negativeTestQuestions].sort(() => Math.random() - 0.5);
    const positiveQuestions = shuffledPositive.slice(0, 3);
    const negativeQuestions = shuffledNegative.slice(0, 2);

    console.log('\n--- RAG Queries (Should Find Answers) ---\n');

    for (const q of positiveQuestions) {
      console.log(`Q: ${q}`);
      const { answer, sources } = await rag.query(q);
      console.log(`A: ${answer}`);
      console.log(`Sources: ${sources.map((s) => `${s.chunk.documentId} (${(s.score * 100).toFixed(1)}%)`).join(', ')}\n`);
    }

    console.log('--- RAG Queries (Should Say "I Don\'t Know") ---\n');

    for (const q of negativeQuestions) {
      console.log(`Q: ${q}`);
      const { answer, sources } = await rag.query(q);
      console.log(`A: ${answer}`);
      console.log(`Sources: ${sources.map((s) => `${s.chunk.documentId} (${(s.score * 100).toFixed(1)}%)`).join(', ')}\n`);
    }

    console.log(`Total chunks: ${await store.count()}`);
  } finally {
    await store.close();
  }
}

main().catch(console.error);
