import { Brain, FileText, SearchIcon } from "lucide-react";
import Link from "next/link";
import SearchBar from "@/components/search/search-bar";
import {
  searchNotes,
  searchSemantic,
  searchMemory,
} from "@/lib/search";
import type { MemorySearchResult, SearchResult } from "@/lib/search";
import { readSettings } from "@/lib/settings/store";

type SearchMode = "fulltext" | "semantic" | "hybrid" | "memory";

async function runNoteSearch(
  query: string,
  mode: Exclude<SearchMode, "memory">,
  limit: number,
  offset: number,
): Promise<{ results: SearchResult[]; total: number }> {
  if (mode === "semantic") {
    return searchSemantic(query, limit, offset);
  }

  if (mode === "hybrid") {
    const [fulltext, semantic] = await Promise.all([
      searchNotes(query, limit * 2, 0),
      searchSemantic(query, limit * 2, 0),
    ]);

    const merged = new Map<string, SearchResult>();
    for (const r of fulltext.results) {
      merged.set(r.slug, { ...r, score: r.score * 0.6 });
    }
    for (const r of semantic.results) {
      const existing = merged.get(r.slug);
      if (existing) {
        existing.score = Math.max(existing.score, r.score * 0.4);
      } else {
        merged.set(r.slug, { ...r, score: r.score * 0.4 });
      }
    }

    const sorted = Array.from(merged.values())
      .sort((a, b) => b.score - a.score)
      .slice(offset, offset + limit);

    return { results: sorted, total: merged.size };
  }

  return searchNotes(query, limit, offset);
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; mode?: string }>;
}) {
  const { q, mode: modeParam } = await searchParams;
  const query = q?.trim() ?? "";
  const settings = readSettings();
  const showMemoryMode = settings.learningMode;
  const allowedModes: SearchMode[] = showMemoryMode
    ? ["fulltext", "semantic", "hybrid", "memory"]
    : ["fulltext", "semantic", "hybrid"];
  const mode = (allowedModes.includes(modeParam as SearchMode)
    ? modeParam
    : "fulltext") as SearchMode;

  let noteResults: SearchResult[] = [];
  let memoryResults: MemorySearchResult[] = [];
  let total = 0;
  let searched = false;

  if (query.length >= 1) {
    searched = true;
    if (mode === "memory") {
      const data = await searchMemory(query, 20, 0);
      memoryResults = data.results;
      total = data.total;
    } else {
      const data = await runNoteSearch(query, mode, 20, 0);
      noteResults = data.results;
      total = data.total;
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <SearchIcon className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Search</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Find notes or recall facts from Hindsight memory
        </p>
      </div>

      <SearchBar
        initialQuery={query}
        initialMode={mode}
        showMemoryMode={showMemoryMode}
      />

      {searched && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {total} result{total !== 1 ? "s" : ""} for &quot;{query}&quot;
            {mode !== "fulltext" && (
              <span className="ml-1 text-xs uppercase tracking-wide">({mode})</span>
            )}
          </p>

          {mode === "memory" ? (
            memoryResults.length === 0 ? (
              <div className="text-center py-16 rounded-xl border border-dashed border-border/60">
                <Brain className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  No memories found — enable Learning Mode and save notes to index them
                </p>
              </div>
            ) : (
              <div className="grid gap-3">
                {memoryResults.map((result) => (
                  <div
                    key={result.id}
                    className="p-4 rounded-xl border border-border/50 bg-card/50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {result.text}
                      </p>
                      {result.type && (
                        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/60 px-1.5 py-0.5 rounded bg-muted shrink-0">
                          {result.type}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : noteResults.length === 0 ? (
            <div className="text-center py-16 rounded-xl border border-dashed border-border/60">
              <FileText className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No results found</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {noteResults.map((result) => (
                <Link
                  key={result.slug}
                  href={`/dashboard/notes/${result.slug}`}
                  className="group block p-4 rounded-xl border border-border/50 bg-card/50 card-hover"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate group-hover:text-primary transition-colors">
                        {result.title}
                      </p>
                      {result.snippet && (
                        <p className="text-sm text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                          {result.snippet}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/60 px-1.5 py-0.5 rounded bg-muted">
                        {result.source}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="h-1 flex-1 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary/40"
                        style={{
                          width: `${Math.min(result.score * 20, 100)}%`,
                        }}
                      />
                    </div>
                    <span className="text-[10px] text-muted-foreground/60 font-mono">
                      {(result.score * 100).toFixed(0)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {!searched && (
        <div className="text-center py-20">
          <SearchIcon className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
          <h2 className="text-lg font-semibold mb-1">Search your knowledge</h2>
          <p className="text-sm text-muted-foreground">
            Fulltext and semantic search across notes
            {showMemoryMode ? " — Memory mode queries Hindsight" : ""}
          </p>
        </div>
      )}
    </div>
  );
}
