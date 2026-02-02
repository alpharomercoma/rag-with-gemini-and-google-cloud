/**
 * Gemini API client for embeddings and generation
 */

import { GoogleGenAI } from '@google/genai';

const EMBEDDING_MODEL = 'gemini-embedding-001';
const EMBEDDING_DIMENSIONS = 3072; // Supports 768, 1536, or 3072 (using 3072 for Vector Search compatibility)
const GENERATION_MODEL = 'gemini-2.5-flash-lite';

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!client) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is required');
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}

/**
 * Generate embedding for text
 */
export async function embed(text: string): Promise<number[]> {
  const ai = getClient();
  const response = await ai.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: text,
    config: { outputDimensionality: EMBEDDING_DIMENSIONS },
  });
  return response.embeddings?.[0]?.values ?? [];
}

export { EMBEDDING_DIMENSIONS };

/**
 * Generate embeddings for multiple texts
 */
export async function embedBatch(texts: string[]): Promise<number[][]> {
  return Promise.all(texts.map(embed));
}

/**
 * Generate text response
 */
export async function generate(prompt: string): Promise<string> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: GENERATION_MODEL,
    contents: prompt,
  });
  return response.text ?? '';
}

/**
 * Generate answer with context (RAG)
 */
export async function answerWithContext(
  question: string,
  context: string[]
): Promise<string> {
  const prompt = `Answer the question based ONLY on the provided context.
If the context doesn't contain the answer, say "I don't have enough information."

Context:
${context.map((c, i) => `[${i + 1}] ${c}`).join('\n\n')}

Question: ${question}

Answer:`;

  return generate(prompt);
}
