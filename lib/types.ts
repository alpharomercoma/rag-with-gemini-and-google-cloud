/**
 * Core types for RAG pipeline
 */

export interface Document {
  id: string;
  title: string;
  content: string;
}

export interface Chunk {
  id: string;
  documentId: string;
  content: string;
  embedding?: number[];
}

export interface SearchResult {
  chunk: Chunk;
  score: number;
}
