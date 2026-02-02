/**
 * RAG with Vertex AI Vector Search
 */

import 'dotenv/config';
import { RAG, VectorSearchStore } from '../lib/index.js';
import { sampleDocuments, testQuestions, negativeTestQuestions } from '../lib/sample-data.js';

async function main() {
  console.log('\n=== RAG with Vertex AI Vector Search ===\n');

  // Create store
  const store = new VectorSearchStore({
    projectId: process.env.GCP_PROJECT_ID ?? '',
    region: process.env.VECTOR_SEARCH_REGION ?? 'asia-southeast1',
    indexEndpoint: process.env.VECTOR_SEARCH_INDEX_ENDPOINT_ID ?? '',
    deployedIndex: process.env.VECTOR_SEARCH_DEPLOYED_INDEX_ID ?? '',
  });

  // Create RAG
  const rag = new RAG(store);

  // Ingest
  console.log('Ingesting documents...');
  await rag.ingest(sampleDocuments);

  // Query with random subset of test questions
  const shuffledPositive = [...testQuestions].sort(() => Math.random() - 0.5);
  const shuffledNegative = [...negativeTestQuestions].sort(() => Math.random() - 0.5);
  const positiveQuestions = shuffledPositive.slice(0, 2);
  const negativeQuestions = shuffledNegative.slice(0, 1);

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

  console.log(`Total chunks: ${store.count()}`);
}

main().catch(console.error);
