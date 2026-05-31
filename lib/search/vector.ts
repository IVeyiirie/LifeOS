import {
  upsertNoteVector,
  searchVectors,
  deleteNoteVector,
} from "@/lib/db/qdrant";
import { getDeepseekApiKey } from "@/lib/ai/deepseek";
import {
  getCachedEmbedding,
  cacheEmbedding,
} from "./embedding-cache";
import type { SearchResult } from "./schemas";

/**
 * Determine the Deepseek embeddings API base URL.
 * Priority: DEEPSEEK_API_URL env var > default.
 */
function getEmbeddingsApiUrl(): string {
  const envUrl = process.env.DEEPSEEK_API_URL;
  if (envUrl) {
    return `${envUrl.replace(/\/+$/, "")}/embeddings`;
  }
  return "https://api.deepseek.com/v1/embeddings";
}

/**
 * Generate an embedding from the Deepseek API using the deepseek-embedding model.
 * Includes content-hash caching to avoid redundant API calls.
 * Falls back gracefully if DEEPSEEK_API_KEY is not set.
 */
async function generateEmbedding(text: string): Promise<number[] | null> {
  const apiKey = getDeepseekApiKey();
  if (!apiKey) return null;

  // Check cache first
  const cached = getCachedEmbedding(text);
  if (cached) return cached;

  const url = getEmbeddingsApiUrl();

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-embedding",
        input: text.slice(0, 8000),
      }),
    });

    if (!res.ok) {
      console.error("Deepseek embedding error:", res.status, await res.text().catch(() => ""));
      return null;
    }

    const data = await res.json();
    const vector = data.data?.[0]?.embedding as number[] | undefined ?? null;

    // Cache the result on success
    if (vector) {
      cacheEmbedding(text, vector);
    }

    return vector;
  } catch (error) {
    console.error("Deepseek embedding failed:", error);
    return null;
  }
}

/**
 * Index a note: generate embedding + upsert to Qdrant.
 * Called during note sync when Learning Mode is on.
 */
export async function indexNoteVector(
  slug: string,
  title: string,
  content: string,
): Promise<boolean> {
  const text = `${title}\n\n${content}`;
  const embedding = await generateEmbedding(text);
  if (!embedding) return false;

  return upsertNoteVector(slug, title, content, embedding);
}

/**
 * Search notes semantically using vector similarity.
 */
export async function searchSemantic(
  query: string,
  limit = 20,
  offset = 0,
): Promise<{ results: SearchResult[]; total: number }> {
  const embedding = await generateEmbedding(query);
  if (!embedding) {
    return { results: [], total: 0 };
  }

  const qdrantResults = await searchVectors(embedding, limit + offset, 0);

  // Apply offset
  const page = qdrantResults.slice(offset, offset + limit);

  const results: SearchResult[] = page.map((r) => ({
    slug: r.slug,
    title: r.slug, // will be filled from filesystem if needed
    snippet: r.snippet ?? "",
    score: r.score,
    source: "qdrant",
  }));

  return { results, total: qdrantResults.length };
}

/**
 * Remove a note's vector from Qdrant.
 */
export async function removeNoteVector(slug: string): Promise<boolean> {
  return deleteNoteVector(slug);
}
