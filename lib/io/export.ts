/**
 * Export Module
 *
 * Exports the full knowledge base as a portable markdown archive (ZIP-like structure
 * using a JSON manifest + markdown concatenation) or individual note downloads.
 */

import { listNoteFiles, readNoteFile, getNotesRootPath } from "@/lib/notes/fs";
import { listHabits } from "@/lib/habits";
import { listCards } from "@/lib/flashcards";

export interface ExportManifest {
  version: 1;
  exportedAt: string;
  stats: {
    notes: number;
    habits: number;
    flashcards: number;
  };
}

/**
 * Build an export manifest with metadata about the knowledge base.
 */
export async function buildExportManifest(): Promise<ExportManifest> {
  const notes = await listNoteFiles();
  const habits = await listHabits();
  const cards = await listCards();

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    stats: {
      notes: notes.length,
      habits: habits.length,
      flashcards: cards.length,
    },
  };
}

/**
 * Generate a full markdown archive as a single string.
 * Each note is prefixed with its slug as a heading separator.
 */
export async function exportAllNotes(): Promise<string> {
  const notes = await listNoteFiles();
  const parts: string[] = [];

  parts.push("# Life OS \u2014 Full Export");
  parts.push(`Exported: ${new Date().toISOString().split("T")[0]}`);
  parts.push(`Total notes: ${notes.length}`);
  parts.push("");
  parts.push("---");
  parts.push("");

  for (const note of notes) {
    const full = await readNoteFile(note.slug);
    if (!full) continue;
    parts.push(`<!-- slug: ${note.slug} -->`);
    parts.push(full.content);
    parts.push("");
    parts.push("---");
    parts.push("");
  }

  return parts.join("\n");
}

/**
 * Download a single note as markdown.
 */
export async function exportNote(slug: string): Promise<{ filename: string; content: string } | null> {
  const note = await readNoteFile(slug);
  if (!note) return null;
  return {
    filename: `${slug}.md`,
    content: note.content,
  };
}
