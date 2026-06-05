import { QdrantClient } from "@qdrant/js-client-rest";
import { isConnectionError } from "@/lib/db/connection-utils";
export type { QdrantClient };

let client: QdrantClient | null = null;

const COLLECTION_NAME = "life_os_notes";

/**
 * Vector dimension for Deepseek embedding model (deepseek-embedding).
 * Exported so other modules can reference the expected size.
 */
export const VECTOR_SIZE = 1024;

function resetClient(): void {
  client = null;
}

function getClient(): QdrantClient | null {
  const url = process.env.QDRANT_URL;
  if (!url) return null;
  if (!client) {
    client = new QdrantClient({ url });
  }
  return client;
}

async function withQdrantRetry<T>(fn: (c: QdrantClient) => Promise<T>): Promise<T> {
  const c = getClient();
  if (!c) throw new Error("Qdrant not configured");
  try {
    return await fn(c);
  } catch (error) {
    if (!isConnectionError(error)) throw error;
    console.warn("[Qdrant] Connection lost — retrying with a fresh client");
    resetClient();
    const retry = getClient();
    if (!retry) throw error;
    return fn(retry);
  }
}

export type QdrantSearchResult = {
  slug: string;
  score: number;
  snippet?: string;
};

/**
 * Ensure the notes collection exists with the correct vector config.
 */
/**
 * Get the Qdrant client instance. Returns null if disabled or URL not configured.
 */
export const getQdrantClient = getClient;

export async function ensureCollection(): Promise<boolean> {
  const c = getClient();
  if (!c) return false;

  try {
    const collections = await c.getCollections();
    const exists = collections.collections?.some(
      (col) => col.name === COLLECTION_NAME,
    );

    if (exists) {
      // Check if existing collection has the correct vector size
      const collectionInfo = await c.getCollection(COLLECTION_NAME);
      const currentSize = collectionInfo.config?.params?.vectors?.size;

      if (currentSize && currentSize !== VECTOR_SIZE) {
        console.warn(
          `Qdrant collection "${COLLECTION_NAME}" has vector size ${currentSize}, ` +
          `expected ${VECTOR_SIZE}. Deleting and recreating...`,
        );
        await c.deleteCollection(COLLECTION_NAME);
        await c.createCollection(COLLECTION_NAME, {
          vectors: { size: VECTOR_SIZE, distance: "Cosine" },
        });
        console.warn(
          `Qdrant collection "${COLLECTION_NAME}" recreated with vector size ${VECTOR_SIZE}.`,
        );

        // Create payload index on slug after recreation
        try {
          await c.createPayloadIndex(COLLECTION_NAME, {
            field_name: "slug",
            field_schema: "keyword",
          });
        } catch (indexError) {
          console.warn("Failed to create slug payload index:", indexError);
        }

        return true;
      }

      // Ensure slug payload index exists on existing collection
      try {
        await c.createPayloadIndex(COLLECTION_NAME, {
          field_name: "slug",
          field_schema: "keyword",
        });
      } catch (indexError) {
        // Index may already exist — that's fine
      }
    } else {
      await c.createCollection(COLLECTION_NAME, {
        vectors: { size: VECTOR_SIZE, distance: "Cosine" },
      });

      // Create payload index on slug for new collections
      try {
        await c.createPayloadIndex(COLLECTION_NAME, {
          field_name: "slug",
          field_schema: "keyword",
        });
      } catch (indexError) {
        console.warn("Failed to create slug payload index:", indexError);
      }
    }

    return true;
  } catch (error) {
    console.error("Qdrant ensureCollection error:", error);
    return false;
  }
}

/**
 * Index a note by generating an embedding and upserting to Qdrant.
 */
export async function upsertNoteVector(
  slug: string,
  title: string,
  content: string,
  embedding: number[],
): Promise<boolean> {
  const c = getClient();
  if (!c) return false;

  try {
    await ensureCollection();
    await c.upsert(COLLECTION_NAME, {
      points: [
        {
          id: slug,
          vector: embedding,
          payload: { slug, title, contentSnippet: content.slice(0, 300) },
        },
      ],
    });
    return true;
  } catch (error) {
    console.error("Qdrant upsert error:", error);
    return false;
  }
}

/**
 * Search Qdrant for notes similar to the given embedding.
 */
export async function searchVectors(
  embedding: number[],
  limit = 10,
  offset = 0,
): Promise<QdrantSearchResult[]> {
  const c = getClient();
  if (!c) return [];

  try {
    await ensureCollection();
    const result = await c.search(COLLECTION_NAME, {
      vector: embedding,
      limit,
      offset,
      with_payload: true,
    });

    return result.map((r) => ({
      slug: (r.payload?.slug as string) ?? "",
      score: r.score ?? 0,
      snippet: (r.payload?.contentSnippet as string) ?? "",
    }));
  } catch (error) {
    console.error("Qdrant search error:", error);
    return [];
  }
}

/**
 * Delete a note's vector from Qdrant.
 */
export async function deleteNoteVector(slug: string): Promise<boolean> {
  const c = getClient();
  if (!c) return false;

  try {
    await c.delete(COLLECTION_NAME, {
      points: [slug],
    });
    return true;
  } catch {
    return false;
  }
}

export async function checkQdrant(): Promise<{
  ok: boolean;
  message?: string;
}> {
  if (!process.env.QDRANT_URL) {
    return { ok: false, message: "QDRANT_URL not set" };
  }
  try {
    await withQdrantRetry((c) => c.getCollections());
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Qdrant unreachable";
    return { ok: false, message };
  }
}
