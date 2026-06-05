export { searchNotes } from "./fulltext";
export { indexNoteVector, searchSemantic, removeNoteVector } from "./vector";
export { searchMemory } from "./memory";
export {
  getCachedEmbedding,
  cacheEmbedding,
  clearEmbeddingCache,
} from "./embedding-cache";
export { searchQuerySchema } from "./schemas";
export type {
  SearchQuery,
  SearchResult,
  SearchResponse,
  MemorySearchResult,
} from "./schemas";
