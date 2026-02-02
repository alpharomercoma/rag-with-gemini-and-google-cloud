/**
 * RAG with Vertex AI Vector Search
 */

import 'dotenv/config';
import { RAG, VectorSearchStore, createTestRunner } from '../lib/index.js';

async function main() {
  console.log('\n=== RAG with Vertex AI Vector Search ===\n');

  const store = new VectorSearchStore({
    projectId: process.env.GCP_PROJECT_ID ?? '',
    region: process.env.VECTOR_SEARCH_REGION ?? 'asia-southeast1',
    indexEndpoint: process.env.VECTOR_SEARCH_INDEX_ENDPOINT_ID ?? '',
    deployedIndex: process.env.VECTOR_SEARCH_DEPLOYED_INDEX_ID ?? '',
  });

  const rag = new RAG(store);
  const runner = createTestRunner({
    positiveCount: 2,
    negativeCount: 1,
    verbose: true,
    showAgentDetails: false,
  });

  await runner.run(rag, 'Basic RAG (Vector Search)', {
    ingestRag: rag,
    skipIngest: false,
  });

  console.log(`Total chunks: ${store.count()}`);
}

main().catch(console.error);
