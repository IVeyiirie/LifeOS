export type WebSearchResult = {
  title: string;
  url: string;
  snippet: string;
};

export type WebSearchResponse = {
  query: string;
  provider: "brave" | "serper" | "duckduckgo";
  results: WebSearchResult[];
};

function webSearchProvider(): WebSearchResponse["provider"] {
  if (process.env.BRAVE_SEARCH_API_KEY?.trim()) return "brave";
  if (process.env.SERPER_API_KEY?.trim()) return "serper";
  return "duckduckgo";
}

async function searchBrave(
  query: string,
  limit: number,
): Promise<WebSearchResult[]> {
  const key = process.env.BRAVE_SEARCH_API_KEY!.trim();
  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.searchParams.set("q", query);
  url.searchParams.set("count", String(Math.min(limit, 10)));

  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "X-Subscription-Token": key,
    },
    signal: AbortSignal.timeout(15_000),
  });

  if (!res.ok) {
    throw new Error(`Brave search failed (${res.status})`);
  }

  const data = (await res.json()) as {
    web?: {
      results?: { title?: string; url?: string; description?: string }[];
    };
  };

  return (data.web?.results ?? []).slice(0, limit).map((r) => ({
    title: r.title ?? "",
    url: r.url ?? "",
    snippet: r.description ?? "",
  }));
}

async function searchSerper(
  query: string,
  limit: number,
): Promise<WebSearchResult[]> {
  const key = process.env.SERPER_API_KEY!.trim();
  const res = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-KEY": key,
    },
    body: JSON.stringify({ q: query, num: Math.min(limit, 10) }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!res.ok) {
    throw new Error(`Serper search failed (${res.status})`);
  }

  const data = (await res.json()) as {
    organic?: { title?: string; link?: string; snippet?: string }[];
  };

  return (data.organic ?? []).slice(0, limit).map((r) => ({
    title: r.title ?? "",
    url: r.link ?? "",
    snippet: r.snippet ?? "",
  }));
}

function decodeDdgRedirect(href: string): string {
  if (href.startsWith("//duckduckgo.com/l/?")) {
    try {
      const u = new URL(`https:${href}`);
      const target = u.searchParams.get("uddg");
      if (target) return decodeURIComponent(target);
    } catch {
      /* keep original */
    }
  }
  if (href.startsWith("//")) return `https:${href}`;
  return href;
}

function stripHtml(text: string): string {
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

async function searchDuckDuckGo(
  query: string,
  limit: number,
): Promise<WebSearchResult[]> {
  const body = new URLSearchParams({ q: query });
  const res = await fetch("https://html.duckduckgo.com/html/", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent":
        "Mozilla/5.0 (compatible; LifeOS-Harness/1.0; +https://github.com/)",
    },
    body,
    signal: AbortSignal.timeout(15_000),
  });

  if (!res.ok) {
    throw new Error(
      `DuckDuckGo search failed (${res.status}) — set BRAVE_SEARCH_API_KEY or SERPER_API_KEY for reliable results`,
    );
  }

  const html = await res.text();
  const results: WebSearchResult[] = [];
  const blockRegex =
    /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>|<div[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/div>)?/gi;

  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(html)) !== null && results.length < limit) {
    const url = decodeDdgRedirect(match[1] ?? "");
    const title = stripHtml(match[2] ?? "");
    const snippet = stripHtml(match[3] ?? match[4] ?? "");
    if (url && title) {
      results.push({ title, url, snippet });
    }
  }

  if (results.length === 0) {
    throw new Error(
      "No web results — set BRAVE_SEARCH_API_KEY or SERPER_API_KEY in .env for better search",
    );
  }

  return results;
}

export async function searchWeb(
  query: string,
  limit = 5,
): Promise<WebSearchResponse> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error("query required");
  }

  const capped = Math.min(Math.max(limit, 1), 10);
  const provider = webSearchProvider();

  const results =
    provider === "brave"
      ? await searchBrave(trimmed, capped)
      : provider === "serper"
        ? await searchSerper(trimmed, capped)
        : await searchDuckDuckGo(trimmed, capped);

  return { query: trimmed, provider, results };
}
