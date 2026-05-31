/**
 * Hindsight AI memory — minimal Phase 2 client (Learning Mode only).
 * Extended in Phase 3 with recall/search capability.
 * @see https://github.com/vectorize-io/hindsight
 */

export type HindsightConfig = {
  baseUrl: string;
};

export type MemoryEntry = {
  id: string;
  text: string;
  metadata?: Record<string, unknown>;
  created_at?: string;
  score?: number;
};

export type HindsightClient = {
  ping: () => Promise<boolean>;
  rememberNote: (note: {
    slug: string;
    title: string;
    content: string;
  }) => Promise<void>;
  /** Search/recall memories by query text. Returns gracefully if Hindsight is down. */
  queryMemories: (
    query: string,
    options?: { limit?: number },
  ) => Promise<{ memories: MemoryEntry[] }>;
};

export function getHindsightConfig(): HindsightConfig {
  const baseUrl = process.env.HINDSIGHT_API_URL ?? "http://localhost:8888";
  return { baseUrl };
}

export function createHindsightClient(): HindsightClient | null {
  const { baseUrl } = getHindsightConfig();
  if (!baseUrl) return null;

  return {
    async ping() {
      try {
        const res = await fetch(`${baseUrl}/health`, {
          method: "GET",
          signal: AbortSignal.timeout(3000),
        });
        return res.ok;
      } catch {
        return false;
      }
    },

    async rememberNote(note) {
      const res = await fetch(`${baseUrl}/v1/memories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `# ${note.title}\n\n${note.content}`,
          metadata: { slug: note.slug, source: "life-os-notes" },
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        throw new Error(`Hindsight returned ${res.status}`);
      }
    },

    /**
     * Query memories via recall/search.
     * Falls back to returning { memories: [] } on failure (Hindsight down, network error, etc.).
     */
    async queryMemories(
      query: string,
      options?: { limit?: number },
    ): Promise<{ memories: MemoryEntry[] }> {
      const limit = options?.limit ?? 10;
      try {
        // Try the recall endpoint first (v1 pattern)
        const res = await fetch(`${baseUrl}/v1/memories/recall`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query, limit }),
          signal: AbortSignal.timeout(5000),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            memories?: MemoryEntry[];
            results?: MemoryEntry[];
          };
          return {
            memories: data.memories ?? data.results ?? [],
          };
        }

        // Fallback: try the search endpoint
        const searchRes = await fetch(
          `${baseUrl}/v1/memories/search?q=${encodeURIComponent(query)}&limit=${limit}`,
          {
            signal: AbortSignal.timeout(5000),
          },
        );

        if (searchRes.ok) {
          const data = (await searchRes.json()) as {
            memories?: MemoryEntry[];
            results?: MemoryEntry[];
          };
          return {
            memories: data.memories ?? data.results ?? [],
          };
        }

        return { memories: [] };
      } catch {
        // Graceful failure — Hindsight may not be running
        return { memories: [] };
      }
    },
  };
}
