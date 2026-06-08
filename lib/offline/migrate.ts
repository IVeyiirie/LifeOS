"use client";

import type { PendingNoteDraft } from "./types";
import { STORES, getAllFromStore, deleteFromStore } from "./db";
import { enqueueSync, listSyncQueue } from "./sync-queue";

/** Move v1 note-drafts store entries into the unified sync queue. */
export async function migrateLegacyNoteDrafts(): Promise<number> {
  if (typeof indexedDB === "undefined") return 0;

  const drafts = await getAllFromStore<PendingNoteDraft>(STORES.NOTE_DRAFTS);
  if (drafts.length === 0) return 0;

  const existing = await listSyncQueue();
  let migrated = 0;

  for (const draft of drafts) {
    const entityKey = draft.slug ?? draft.id;
    const alreadyQueued = existing.some(
      (e) =>
        (e.kind === "note-create" || e.kind === "note-update") &&
        e.entityKey === entityKey,
    );
    if (!alreadyQueued) {
      await enqueueSync({
        kind: draft.method === "PUT" && draft.slug ? "note-update" : "note-create",
        entityKey,
        url: draft.method === "PUT" && draft.slug ? `/api/notes/${draft.slug}` : "/api/notes",
        method: draft.method,
        body: { title: draft.title, content: draft.content },
      });
      migrated += 1;
    }
    await deleteFromStore(STORES.NOTE_DRAFTS, draft.id);
  }

  return migrated;
}
