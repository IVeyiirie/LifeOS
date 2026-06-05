/**
 * Hindsight AI memory client for Life OS.
 * @see https://github.com/vectorize-io/hindsight
 * @see .agents/skills/hindsight-docs/references/openapi.json
 */

export type HindsightConfig = {
  baseUrl: string;
  bankId: string;
};

export type MemoryEntry = {
  id: string;
  text: string;
  type?: string | null;
  metadata?: Record<string, unknown>;
  created_at?: string;
  score?: number;
};

export type RetainItem = {
  content: string;
  context?: string | null;
  document_id?: string | null;
  metadata?: Record<string, string> | null;
  tags?: string[] | null;
  timestamp?: string | null;
};

export type HindsightClient = {
  ping: () => Promise<boolean>;
  ensureBank: () => Promise<void>;
  retain: (items: RetainItem[], opts?: { async?: boolean }) => Promise<void>;
  recall: (
    query: string,
    options?: { limit?: number; types?: string[]; budget?: "low" | "mid" | "high" },
  ) => Promise<{ memories: MemoryEntry[] }>;
  reflect: (
    query: string,
    options?: { budget?: "low" | "mid" | "high"; context?: string },
  ) => Promise<{ text: string } | null>;
  rememberNote: (note: {
    slug: string;
    title: string;
    content: string;
  }) => Promise<void>;
  /** @deprecated Prefer recall() — kept for existing callers */
  queryMemories: (
    query: string,
    options?: { limit?: number },
  ) => Promise<{ memories: MemoryEntry[] }>;
};

const PING_TIMEOUT_MS = 5_000;
const RECALL_TIMEOUT_MS = 15_000;
const RETAIN_TIMEOUT_MS = 30_000;

let ensureBankPromise: Promise<void> | null = null;

export function getHindsightConfig(): HindsightConfig | null {
  const baseUrl = process.env.HINDSIGHT_API_URL?.trim();
  if (!baseUrl) return null;
  return {
    baseUrl: baseUrl.replace(/\/$/, ""),
    bankId: process.env.HINDSIGHT_BANK_ID?.trim() || "life-os",
  };
}

function bankRoot(config: HindsightConfig): string {
  return `${config.baseUrl}/v1/default/banks/${encodeURIComponent(config.bankId)}`;
}

function stringMetadata(
  metadata?: Record<string, unknown>,
): Record<string, string> | undefined {
  if (!metadata) return undefined;
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (value === undefined || value === null) continue;
    out[key] = typeof value === "string" ? value : JSON.stringify(value);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

async function fetchJson<T>(
  url: string,
  init: RequestInit & { timeoutMs?: number },
): Promise<T> {
  const { timeoutMs = PING_TIMEOUT_MS, ...rest } = init;
  const res = await fetch(url, {
    ...rest,
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Hindsight ${res.status}${body ? `: ${body.slice(0, 200)}` : ""}`,
    );
  }
  return res.json() as Promise<T>;
}

export function createHindsightClient(): HindsightClient | null {
  const config = getHindsightConfig();
  if (!config) return null;

  const root = bankRoot(config);

  async function ensureBank(): Promise<void> {
    if (!ensureBankPromise) {
      ensureBankPromise = fetchJson(`${root}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Life OS",
          mission:
            "Personal knowledge and agent memory for Life OS — notes, habits, goals, tutoring, and AI assistant context.",
        }),
        timeoutMs: PING_TIMEOUT_MS,
      })
        .then(() => undefined)
        .catch((error) => {
          ensureBankPromise = null;
          throw error;
        });
    }
    await ensureBankPromise;
  }

  return {
    async ping() {
      try {
        const res = await fetch(`${config.baseUrl}/health`, {
          method: "GET",
          signal: AbortSignal.timeout(PING_TIMEOUT_MS),
        });
        return res.ok;
      } catch {
        return false;
      }
    },

    ensureBank,

    async retain(items, opts) {
      if (items.length === 0) return;
      await ensureBank();
      await fetchJson(`${root}/memories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          async: opts?.async ?? true,
        }),
        timeoutMs: RETAIN_TIMEOUT_MS,
      });
    },

    async recall(query, options) {
      if (!query.trim()) return { memories: [] };
      try {
        await ensureBank();
        const data = await fetchJson<{
          results?: Array<{
            id?: string;
            text?: string;
            type?: string | null;
            context?: string | null;
            score?: number;
          }>;
        }>(`${root}/memories/recall`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query,
            budget: options?.budget ?? "mid",
            max_tokens: Math.min((options?.limit ?? 10) * 400, 4096),
            types: options?.types,
          }),
          timeoutMs: RECALL_TIMEOUT_MS,
        });

        const limit = options?.limit ?? 10;
        const memories: MemoryEntry[] = (data.results ?? [])
          .slice(0, limit)
          .map((r, index) => ({
            id: r.id ?? `recall-${index}`,
            text: r.text ?? "",
            type: r.type,
            score: r.score,
          }));

        return { memories };
      } catch {
        return { memories: [] };
      }
    },

    async reflect(query, options) {
      if (!query.trim()) return null;
      try {
        await ensureBank();
        const data = await fetchJson<{ text?: string }>(`${root}/reflect`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query,
            budget: options?.budget ?? "low",
            context: options?.context,
          }),
          timeoutMs: RECALL_TIMEOUT_MS,
        });
        return data.text ? { text: data.text } : null;
      } catch {
        return null;
      }
    },

    async rememberNote(note) {
      await this.retain(
        [
          {
            content: `# ${note.title}\n\n${note.content}`,
            context: "Life OS markdown note",
            document_id: `note:${note.slug}`,
            metadata: stringMetadata({
              slug: note.slug,
              source: "life-os-notes",
              title: note.title,
            }),
            tags: ["life-os", "note"],
          },
        ],
        { async: true },
      );
    },

    async queryMemories(query, options) {
      return this.recall(query, options);
    },
  };
}

export async function checkHindsight(): Promise<{
  ok: boolean;
  message?: string;
}> {
  const config = getHindsightConfig();
  if (!config) {
    return { ok: false, message: "HINDSIGHT_API_URL not set" };
  }

  const client = createHindsightClient();
  if (!client) {
    return { ok: false, message: "Hindsight client unavailable" };
  }

  const up = await client.ping();
  if (!up) {
    return { ok: false, message: "Hindsight unreachable" };
  }

  try {
    await client.ensureBank();
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Bank setup failed",
    };
  }
}
