import { apiFetch } from "../client";
import type { NoteSummary, Note, CreateNoteInput } from "@lifeos/shared";

export async function listNotes(): Promise<{ notes: NoteSummary[] }> {
  return apiFetch("/api/notes");
}

export async function getNote(slug: string): Promise<{ note: Note }> {
  return apiFetch(`/api/notes/${slug}`);
}

export async function createNote(
  input: CreateNoteInput,
): Promise<{ note: Note }> {
  return apiFetch("/api/notes", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
