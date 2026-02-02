/**
 * Document chunking based on Google's recommendations
 *
 * - Layout-aware: respects paragraphs and sentences
 * - Default 500 tokens (~2000 chars)
 * - Includes document title for context
 * - Overlap for continuity
 */

import type { Document, Chunk } from './types.js';

// Google recommends 100-500 tokens (500 default)
const CHUNK_SIZE = 2000; // ~500 tokens
const OVERLAP = 200;     // ~50 tokens

/**
 * Layout-aware text chunking
 */
export function chunkText(text: string): string[] {
  const chunks: string[] = [];

  // Normalize and split by paragraphs
  const normalized = text.replace(/\r\n/g, '\n').trim();
  const paragraphs = normalized.split(/\n\n+/);

  let current = '';

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    if (current && current.length + trimmed.length + 2 > CHUNK_SIZE) {
      chunks.push(current);
      // Keep overlap from previous chunk
      current = getOverlap(current) + '\n\n' + trimmed;
    } else {
      current += (current ? '\n\n' : '') + trimmed;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

/**
 * Get overlap text, breaking at sentence
 */
function getOverlap(text: string): string {
  if (text.length <= OVERLAP) return text;

  const segment = text.slice(-OVERLAP);
  const sentenceBreak = segment.search(/[.!?]\s+/);

  return sentenceBreak > 0 ? segment.slice(sentenceBreak + 2) : segment;
}

/**
 * Chunk document with title context
 */
export function chunkDocument(doc: Document): Chunk[] {
  const texts = chunkText(doc.content);

  return texts.map((content, i) => ({
    id: `${doc.id}-${i}`,
    documentId: doc.id,
    content: `[${doc.title}]\n${content}`,
  }));
}

/**
 * Chunk multiple documents
 */
export function chunkDocuments(docs: Document[]): Chunk[] {
  return docs.flatMap(chunkDocument);
}
