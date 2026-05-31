import { FileText, SearchIcon } from "lucide-react";
import Link from "next/link";
import SearchBar from "@/components/search/search-bar";
import { searchNotes } from "@/lib/search";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  let results: Awaited<ReturnType<typeof searchNotes>>["results"] = [];
  let total = 0;
  let searched = false;

  if (query.length >= 1) {
    searched = true;
    const data = await searchNotes(query, 20, 0);
    results = data.results;
    total = data.total;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <SearchIcon className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Search</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Find notes across your knowledge base
        </p>
      </div>

      {/* Search bar */}
      <SearchBar initialQuery={query} />

      {/* Results */}
      {searched && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {total} result{total !== 1 ? "s" : ""} for &quot;{query}&quot;
          </p>

          {results.length === 0 ? (
            <div className="text-center py-16 rounded-xl border border-dashed border-border/60">
              <FileText className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                No results found
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {results.map((result) => (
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
          <h2 className="text-lg font-semibold mb-1">Search your notes</h2>
          <p className="text-sm text-muted-foreground">
            Type above to search titles and content
          </p>
        </div>
      )}
    </div>
  );
}
