export { searchNotes } from "./fulltext";
export { indexNoteVector, searchSemantic, removeNoteVector } from "./vector";
export {
  getCachedEmbedding,
  cacheEmbedding,
  clearEmbeddingCache,
} from "./embedding-cache";
export { searchQuerySchema } from "./schemas";
export type { SearchQuery, SearchResult, SearchResponse } from "./schemas";
