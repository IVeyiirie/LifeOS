import { getNeo4jClient } from "@/lib/db/neo4j";
import { listNoteFiles, readNoteFile } from "./fs";
import { extractWikilinks, slugifyNoteTitle } from "./wikilinks";

export interface Backlink {
  slug: string;
  title: string;
  snippet: string;
}

function extractSnippet(content: string, targetSlug: string, maxLen = 120): string {
  const pattern = `[[${targetSlug}]]`;
  const idx = content.indexOf(pattern);
  if (idx === -1) {
    // Try alternate casing or [[targetSlug|label]] patterns
    const altPattern = new RegExp(`\\[\\[[^\\]]*${targetSlug}[^\\]]*\\]\\]`, "i");
    const match = content.match(altPattern);
    if (match && match.index !== undefined) {
      const start = Math.max(0, match.index - 40);
      const end = Math.min(content.length, match.index + match[0].length + 60);
      let snippet = content.slice(start, end).replace(/\n/g, " ").trim();
      if (start > 0) snippet = `…${snippet}`;
      if (end < content.length) snippet = `${snippet}…`;
      return snippet;
    }
    return "";
  }

  const start = Math.max(0, idx - 40);
  const end = Math.min(content.length, idx + pattern.length + 60);
  let snippet = content.slice(start, end).replace(/\n/g, " ").trim();
  if (start > 0) snippet = `…${snippet}`;
  if (end < content.length) snippet = `${snippet}…`;
  return snippet;
}

/**
 * Find all notes that link TO the given slug via [[wikilinks]].
 * Uses Neo4j if available, falls back to filesystem scan.
 */
export async function getBacklinks(slug: string): Promise<Backlink[]> {
  const client = getNeo4jClient();

  if (client) {
    try {
      const result = await client.run(
        `MATCH (n)-[:LINKS_TO]->(t {slug: $slug})
         RETURN n.slug AS slug, n.title AS title`,
        { slug },
      );

      const backlinks: Backlink[] = [];
      for (const record of result.records) {
        const r = record as { slug?: string; title?: string };
        const note = await readNoteFile(r.slug as string);
        backlinks.push({
          slug: r.slug as string,
          title: (r.title as string) ?? (r.slug as string),
          snippet: note ? extractSnippet(note.content, slug) : "",
        });
      }
      return backlinks;
    } catch {
      // Fall through
    }
  }

  return getBacklinksFromFilesystem(slug);
}

async function getBacklinksFromFilesystem(slug: string): Promise<Backlink[]> {
  const notes = await listNoteFiles();
  const backlinks: Backlink[] = [];

  for (const note of notes) {
    if (note.slug === slug) continue;
    const full = await readNoteFile(note.slug);
    if (!full) continue;

    const wikilinks = extractWikilinks(full.content);
    const linkedSlugs = wikilinks.map(slugifyNoteTitle);
    if (linkedSlugs.includes(slug)) {
      backlinks.push({
        slug: note.slug,
        title: note.title,
        snippet: extractSnippet(full.content, slug),
      });
    }
  }

  return backlinks;
}
