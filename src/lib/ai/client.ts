import { google } from "@ai-sdk/google";

/** Chat completion model used for RAG answers. Overridable via ChatbotConfiguration.modelName. */
export const DEFAULT_CHAT_MODEL = "gemini-flash-lite-latest";

/**
 * Embedding model — gemini-embedding-001 outputs up to 3072 dimensions but
 * supports Matryoshka truncation via `outputDimensionality`; truncated to
 * 768 here to stay in sync with the `vector(768)` column in
 * DocumentChunk.embedding.
 */
export const EMBEDDING_MODEL = "gemini-embedding-001";
export const EMBEDDING_DIMENSIONS = 768;

export function chatModel(modelName = DEFAULT_CHAT_MODEL) {
  return google(modelName);
}

export function embeddingModel() {
  return google.embedding(EMBEDDING_MODEL);
}
