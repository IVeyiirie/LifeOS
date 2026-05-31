import { getPostgresClient, type PostgresClient } from "@/lib/db/postgres";
import { listNoteFiles, readNoteFile } from "@/lib/notes/fs";
import type { SearchResult } from "./schemas";

function extractSnippet(content: string, query: string, maxLen = 160): string {
  const lower = content.toLowerCase();
  const qLower = query.toLowerCase();
  const idx = lower.indexOf(qLower);

  if (idx === -1) return content.slice(0, maxLen).replace(/\n/g, " ").trim();

  const start = Math.max(0, idx - 60);
  const end = Math.min(content.length, idx + qLower.length + 80);
  let snippet = content.slice(start, end).replace(/\n/g, " ").trim();
  if (start > 0) snippet = `…${snippet}`;
  if (end < content.length) snippet = `${snippet}…`;
  return snippet;
}

function scoreResult(
  title: string,
  content: string,
  query: string,
): number {
  const qLower = query.toLowerCase();
  const titleLower = title.toLowerCase();
  const contentLower = content.toLowerCase();

  let score = 0;
  // Title match is high value
  if (titleLower === qLower) score += 10;
  else if (titleLower.includes(qLower)) score += 5;
  else if (titleLower.split(/\s+/).some((w) => w.startsWith(qLower))) score += 3;

  // Content match
  const matches = (contentLower.match(new RegExp(qLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) || []);
  score += Math.min(matches.length * 0.5, 5);

  return score;
}

/**
 * Full-text search using PostgreSQL tsvector.
 * Falls back to filesystem grep if PG is unavailable.
 */
export async function searchNotes(
  query: string,
  limit = 20,
  offset = 0,
): Promise<{ results: SearchResult[]; total: number }> {
  const client = getPostgresClient();

  if (client) {
    return searchPostgres(client, query, limit, offset);
  }

  return searchFilesystem(query, limit, offset);
}

async function searchPostgres(
  client: PostgresClient,
  query: string,
  limit: number,
  offset: number,
): Promise<{ results: SearchResult[]; total: number }> {
  try {
    // Use websearch_to_tsquery for a user-friendly query syntax
    const countResult = await client.query(
      `SELECT COUNT(*) as total
       FROM notes
       WHERE search_vector @@ websearch_to_tsquery('english', $1)`,
      [query],
    );
    const total = parseInt(countResult.rows[0]?.total ?? "0", 10);

    const dataResult = await client.query(
      `SELECT slug, title, updated_at,
              ts_headline('english', title, websearch_to_tsquery('english', $1),
                'StartSel=<mark>, StopSel=</mark>, MaxWords=20, MinWords=5') as title_hl,
              file_path,
              ts_rank(search_vector, websearch_to_tsquery('english', $1)) as rank
       FROM notes
       WHERE search_vector @@ websearch_to_tsquery('english', $1)
       ORDER BY rank DESC
       LIMIT $2 OFFSET $3`,
      [query, limit, offset],
    );

    const results: SearchResult[] = [];
    for (const row of dataResult.rows) {
      // Read the file to extract a content snippet
      let snippet = "";
      try {
        const note = await readNoteFile(row.slug);
        if (note) {
          snippet = extractSnippet(note.content, query);
        }
      } catch {
        snippet = `Found in: ${row.file_path ?? "unknown"}`;
      }

      results.push({
        slug: row.slug,
        title: row.title_hl?.replace(/<mark>/g, "").replace(/<\/mark>/g, "") ?? row.title,
        snippet,
        score: parseFloat(row.rank ?? "0"),
        source: "postgres",
        updatedAt: row.updated_at,
      });
    }

    return { results, total };
  } catch (error) {
    console.error("Postgres search failed, falling back to filesystem:", error);
    return searchFilesystem(query, limit, offset);
  }
}

async function searchFilesystem(
  query: string,
  limit: number,
  offset: number,
): Promise<{ results: SearchResult[]; total: number }> {
  const notes = await listNoteFiles();

  const scored: { note: typeof notes[number]; score: number; snippet: string }[] = [];

  for (const note of notes) {
    const full = await readNoteFile(note.slug);
    if (!full) continue;

    const content = full.content;
    const score = scoreResult(note.title, content, query);
    if (score <= 0) continue;

    scored.push({
      note,
      score,
      snippet: extractSnippet(content, query),
    });
  }

  scored.sort((a, b) => b.score - a.score);
  const total = scored.length;
  const page = scored.slice(offset, offset + limit);

  const results: SearchResult[] = page.map((s) => ({
    slug: s.note.slug,
    title: s.note.title,
    snippet: s.snippet,
    score: s.score,
    source: "filesystem",
    updatedAt: s.note.updatedAt,
  }));

  return { results, total };
}
