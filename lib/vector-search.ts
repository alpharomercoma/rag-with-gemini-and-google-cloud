/**
 * Vertex AI Vector Search client
 */

import { GoogleAuth } from 'google-auth-library';
import type { Chunk, SearchResult } from './types.js';

export interface VectorSearchConfig {
  projectId: string;
  region: string;
  indexEndpoint: string;
  deployedIndex: string;
}

export class VectorSearchStore {
  private config: VectorSearchConfig;
  private auth: GoogleAuth;
  private chunks: Map<string, Chunk> = new Map();

  constructor(config: VectorSearchConfig) {
    this.config = config;
    this.auth = new GoogleAuth({
      scopes: ['https://www.googleapis.com/auth/cloud-platform'],
    });
  }

  /**
   * Store chunks locally (Vector Search doesn't store content)
   */
  async insert(chunks: Chunk[]): Promise<void> {
    for (const chunk of chunks) {
      this.chunks.set(chunk.id, chunk);
    }
    // In production: upload embeddings to GCS for index update
  }

  /**
   * Search using findNeighbors API
   */
  async search(embedding: number[], limit = 5): Promise<SearchResult[]> {
    const client = await this.auth.getClient();
    const token = await client.getAccessToken();

    const url = `https://${this.config.region}-aiplatform.googleapis.com/v1/` +
      `projects/${this.config.projectId}/locations/${this.config.region}/` +
      `indexEndpoints/${this.config.indexEndpoint}:findNeighbors`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deployedIndexId: this.config.deployedIndex,
        queries: [{
          datapoint: { datapointId: 'query', featureVector: embedding },
          neighborCount: limit,
        }],
      }),
    });

    if (!response.ok) {
      throw new Error(`Vector Search error: ${response.status}`);
    }

    const data = await response.json() as {
      nearestNeighbors?: Array<{
        neighbors?: Array<{ datapoint: { datapointId: string }; distance: number }>;
      }>;
    };

    const neighbors = data.nearestNeighbors?.[0]?.neighbors ?? [];

    return neighbors.map((n) => ({
      chunk: this.chunks.get(n.datapoint.datapointId) ?? {
        id: n.datapoint.datapointId,
        documentId: 'unknown',
        content: '[Not found]',
      },
      score: 1 - n.distance,
    }));
  }

  /**
   * Count stored chunks
   */
  count(): number {
    return this.chunks.size;
  }

  /**
   * Clear local storage
   */
  clear(): void {
    this.chunks.clear();
  }
}
