import { NextRequest, NextResponse } from "next/server";
import { searchNotes, searchSemantic, searchMemory, searchQuerySchema } from "@/lib/search";
import type { SearchResult } from "@/lib/search";
import { readSettings } from "@/lib/settings/store";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const raw: Record<string, string> = {};
  searchParams.forEach((v, k) => { raw[k] = v; });

  const parsed = searchQuerySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { q, mode, limit, offset } = parsed.data;

  try {
    if (mode === "memory") {
      if (!readSettings().learningMode) {
        return NextResponse.json(
          { error: "Memory search requires Learning Mode (Settings)" },
          { status: 400 },
        );
      }
      const { results, total } = await searchMemory(q, limit, offset);
      return NextResponse.json({ results, total, query: q, mode });
    }

    if (mode === "semantic") {
      const { results, total } = await searchSemantic(q, limit, offset);
      return NextResponse.json({ results, total, query: q, mode });
    }

    if (mode === "hybrid") {
      // Run both searches in parallel and merge by score
      const [fulltext, semantic] = await Promise.all([
        searchNotes(q, limit * 2, 0),
        searchSemantic(q, limit * 2, 0),
      ]);

      // Merge results, dedup by slug, keep highest score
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

      return NextResponse.json({
        results: sorted,
        total: merged.size,
        query: q,
        mode,
      });
    }

    // fulltext mode (default)
    const { results, total } = await searchNotes(q, limit, offset);
    return NextResponse.json({ results, total, query: q, mode });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json(
      { error: "Search failed" },
      { status: 500 },
    );
  }
}
