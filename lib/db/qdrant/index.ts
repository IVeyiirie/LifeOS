/**
 * Qdrant client stub — vector search (Phase 2+).
 */

export type QdrantClient = {
  health: () => Promise<boolean>;
};

export function getQdrantClient(): QdrantClient {
  throw new Error("Qdrant client not configured (Phase 2)");
}
