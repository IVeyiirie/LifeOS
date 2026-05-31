/**
 * Import Module
 *
 * Supports importing notes from:
 * - Obsidian vaults (markdown files with [[wikilinks]])
 * - Standard markdown files
 * - Life OS export archives
 */

import { writeNoteFile } from "@/lib/notes/fs";

export interface ImportResult {
  imported: number;
  skipped: number;
  errors: string[];
  notes: Array<{ slug: string; title: string }>;
}

/**
 * Parse a markdown file and extract the title.
 */
function parseTitle(content: string, filename: string): string {
  // Try H1 heading first
  const heading = content.match(/^#\s+(.+)$/m);
  if (heading?.[1]) return heading[1].trim();
  // Try filename without extension
  return filename.replace(/\.md$/i, "").replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Generate a slug from a title.
 */
function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100) || "untitled";
}

/**
 * Import a single markdown note.
 */
export async function importNote(
  content: string,
  filename?: string,
): Promise<{ slug: string; title: string }> {
  const title = parseTitle(content, filename ?? "untitled.md");
  const slug = slugify(title);

  // If slug exists, append a timestamp to avoid overwriting
  const finalSlug = await uniqueSlug(slug);

  await writeNoteFile(finalSlug, content);
  return { slug: finalSlug, title };
}

/**
 * Import multiple notes at once.
 */
export async function importNotes(
  notes: Array<{ content: string; filename?: string }>,
): Promise<ImportResult> {
  const result: ImportResult = { imported: 0, skipped: 0, errors: [], notes: [] };

  for (const note of notes) {
    try {
      if (!note.content?.trim()) {
        result.skipped++;
        continue;
      }
      const imported = await importNote(note.content, note.filename);
      result.imported++;
      result.notes.push(imported);
    } catch (error) {
      result.errors.push(
        `Failed to import ${note.filename ?? "unknown"}: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  return result;
}

/**
 * Ensure unique slug by appending -1, -2 etc. if needed.
 */
async function uniqueSlug(slug: string): Promise<string> {
  try {
    const { readNoteFile } = await import("@/lib/notes/fs");
    const existing = await readNoteFile(slug);
    if (!existing) return slug;

    let counter = 1;
    while (await readNoteFile(`${slug}-${counter}`)) {
      counter++;
    }
    return `${slug}-${counter}`;
  } catch {
    return slug;
  }
}
