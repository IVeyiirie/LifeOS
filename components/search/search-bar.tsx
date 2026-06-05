"use client";

import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { useState, useCallback, useRef, useEffect } from "react";

export type SearchMode = "fulltext" | "semantic" | "hybrid" | "memory";

interface SearchBarProps {
  initialQuery?: string;
  initialMode?: SearchMode;
  showMemoryMode?: boolean;
}

export default function SearchBar({
  initialQuery = "",
  initialMode = "fulltext",
  showMemoryMode = false,
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState<SearchMode>(initialMode);
  const inputRef = useRef<HTMLInputElement>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useCallback(
    (value: string, searchMode: SearchMode) => {
      const params = new URLSearchParams();
      if (value.trim()) params.set("q", value.trim());
      if (searchMode !== "fulltext") params.set("mode", searchMode);
      router.push(`/dashboard/search?${params.toString()}`);
    },
    [router],
  );

  const handleChange = useCallback(
    (value: string) => {
      setQuery(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => navigate(value, mode), 300);
    },
    [mode, navigate],
  );

  const handleModeChange = useCallback(
    (newMode: SearchMode) => {
      setMode(newMode);
      if (query.trim()) navigate(query, newMode);
    },
    [query, navigate],
  );

  const clear = useCallback(() => {
    setQuery("");
    router.push(`/dashboard/search${mode !== "fulltext" ? `?mode=${mode}` : ""}`);
    inputRef.current?.focus();
  }, [router, mode]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const modes = [
    { id: "fulltext" as const, label: "Fulltext" },
    { id: "semantic" as const, label: "Semantic" },
    { id: "hybrid" as const, label: "Hybrid" },
    ...(showMemoryMode ? [{ id: "memory" as const, label: "Memory" }] : []),
  ];

  return (
    <div className="space-y-3">
      <div className="relative group">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60 group-focus-within:text-primary transition-colors" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={
            mode === "memory"
              ? "Search Hindsight memories..."
              : "Search notes..."
          }
          className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-border/50 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
          autoFocus
        />
        {query && (
          <button
            onClick={clear}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {modes.map((m) => (
          <button
            key={m.id}
            onClick={() => handleModeChange(m.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              mode === m.id
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-border/50 text-muted-foreground hover:text-foreground"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}
