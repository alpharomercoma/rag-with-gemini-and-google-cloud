/**
 * PostgreSQL + pgvector store (works with Cloud SQL and AlloyDB)
 */

import pg from 'pg';
import pgvector from 'pgvector/pg';
import type { Chunk, SearchResult } from './types.js';

const { Pool } = pg;

export interface PgConfig {
  host: string;
  port?: number;
  database: string;
  user: string;
  password: string;
  ssl?: boolean;
}

export class PgVectorStore {
  private pool: pg.Pool;
  private table: string;
  private dimensions: number;

  constructor (config: PgConfig, table = 'embeddings', dimensions = 3072) {
    this.pool = new Pool({
      ...config,
      port: config.port ?? 5432,
      ssl: config.ssl ? { rejectUnauthorized: false } : undefined,
    });
    this.table = table;
    this.dimensions = dimensions;
  }

  /**
   * Initialize table and extension
   */
  async init(): Promise<void> {
    const client = await this.pool.connect();
    try {
      // Create extension FIRST
      await client.query('CREATE EXTENSION IF NOT EXISTS vector');
      // Then register types
      await pgvector.registerTypes(client);
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${this.table} (
          id TEXT PRIMARY KEY,
          document_id TEXT NOT NULL,
          content TEXT NOT NULL,
          embedding vector(${this.dimensions})
        )
      `);
      await client.query(`
        CREATE INDEX IF NOT EXISTS ${this.table}_embedding_idx
        ON ${this.table} USING hnsw (embedding vector_cosine_ops)
      `).catch(() => {
        // HNSW might not be available, that's ok
      });
    } finally {
      client.release();
    }
  }

  /**
   * Insert chunks with embeddings
   */
  async insert(chunks: Chunk[]): Promise<void> {
    const client = await this.pool.connect();
    try {
      for (const chunk of chunks) {
        if (!chunk.embedding) continue;
        await client.query(
          `INSERT INTO ${this.table} (id, document_id, content, embedding)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id) DO UPDATE SET content = $3, embedding = $4`,
          [chunk.id, chunk.documentId, chunk.content, pgvector.toSql(chunk.embedding)]
        );
      }
    } finally {
      client.release();
    }
  }

  /**
   * Search for similar chunks
   */
  async search(embedding: number[], limit = 5): Promise<SearchResult[]> {
    const result = await this.pool.query(
      `SELECT id, document_id, content, 1 - (embedding <=> $1) as score
       FROM ${this.table}
       ORDER BY embedding <=> $1
       LIMIT $2`,
      [pgvector.toSql(embedding), limit]
    );

    return result.rows.map((row) => ({
      chunk: {
        id: row.id,
        documentId: row.document_id,
        content: row.content,
      },
      score: parseFloat(row.score),
    }));
  }

  /**
   * Delete all data
   */
  async clear(): Promise<void> {
    await this.pool.query(`TRUNCATE TABLE ${this.table}`);
  }

  /**
   * Count total chunks
   */
  async count(): Promise<number> {
    const result = await this.pool.query(`SELECT COUNT(*) FROM ${this.table}`);
    return parseInt(result.rows[0].count, 10);
  }

  /**
   * Close connection
   */
  async close(): Promise<void> {
    await this.pool.end();
  }
}
