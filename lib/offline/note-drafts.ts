"use client";

/**
 * Backward-compatible note save API — delegates to the unified offline layer.
 */

export type {
  NoteSaveResult,
  NoteSaveSyncStep,
  PendingNoteDraft,
} from "./types";

import { countSyncQueue, listSyncQueue } from "./sync-queue";
import { saveNote, flushOfflineQueue } from "./mutations";

export async function listPendingNoteDrafts() {
  const entries = await listSyncQueue();
  return entries
    .filter((e) => e.kind === "note-create" || e.kind === "note-update")
    .map((e) => ({
      id: e.id,
      slug: e.entityKey.startsWith("draft-") ? undefined : e.entityKey,
      title: String(e.body.title ?? ""),
      content: String(e.body.content ?? ""),
      method: e.kind === "note-update" ? ("PUT" as const) : ("POST" as const),
      updatedAt: e.updatedAt,
    }));
}

export async function countPendingNoteDrafts(): Promise<number> {
  const entries = await listSyncQueue();
  return entries.filter((e) => e.kind === "note-create" || e.kind === "note-update").length;
}

export async function queueNoteDraft(input: {
  id?: string;
  slug?: string;
  title: string;
  content: string;
  method: "POST" | "PUT";
}): Promise<import("./types").PendingNoteDraft> {
  const result = await saveNote({
    slug: input.slug,
    title: input.title,
    content: input.content,
    isEdit: input.method === "PUT" && Boolean(input.slug),
    skipQueue: false,
  });
  if (!result.ok && result.queued) {
    const drafts = await listPendingNoteDrafts();
    return (
      drafts[drafts.length - 1] ?? {
        id: input.id ?? crypto.randomUUID(),
        slug: input.slug,
        title: input.title,
        content: input.content,
        method: input.method,
        updatedAt: Date.now(),
      }
    );
  }
  throw new Error("Failed to queue note draft");
}

export async function removeNoteDraft(id: string): Promise<void> {
  const { removeSyncEntry } = await import("./sync-queue");
  await removeSyncEntry(id);
}

export const saveNoteOnline = saveNote;

export async function flushPendingNoteDrafts() {
  return flushOfflineQueue();
}

export async function countPendingChanges(): Promise<number> {
  return countSyncQueue();
}
