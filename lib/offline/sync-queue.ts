"use client";

import { STORES, getAllFromStore, deleteFromStore, putInStore, runOfflineTransaction } from "./db";
import type { SyncKind, SyncQueueEntry } from "./types";

export async function listSyncQueue(): Promise<SyncQueueEntry[]> {
  if (typeof indexedDB === "undefined") return [];
  const entries = await getAllFromStore<SyncQueueEntry>(STORES.SYNC_QUEUE);
  return entries.sort((a, b) => a.updatedAt - b.updatedAt);
}

export async function countSyncQueue(): Promise<number> {
  const entries = await listSyncQueue();
  return entries.length;
}

export async function enqueueSync(
  input: Omit<SyncQueueEntry, "id" | "updatedAt"> & { id?: string },
): Promise<SyncQueueEntry> {
  const existing = await listSyncQueue();
  const match = existing.find(
    (e) => e.kind === input.kind && e.entityKey === input.entityKey,
  );

  const entry: SyncQueueEntry = {
    id: match?.id ?? input.id ?? crypto.randomUUID(),
    kind: input.kind,
    entityKey: input.entityKey,
    url: input.url,
    method: input.method,
    body: input.body,
    localId: input.localId ?? match?.localId,
    updatedAt: Date.now(),
  };

  await putInStore(STORES.SYNC_QUEUE, entry);
  window.dispatchEvent(new Event("offline-queue-changed"));
  return entry;
}

export async function removeSyncEntry(id: string): Promise<void> {
  await deleteFromStore(STORES.SYNC_QUEUE, id);
  window.dispatchEvent(new Event("offline-queue-changed"));
}

export async function clearSyncQueue(): Promise<void> {
  await runOfflineTransaction(STORES.SYNC_QUEUE, "readwrite", async (stores) => {
    const store = stores[STORES.SYNC_QUEUE]!;
    await new Promise<void>((resolve, reject) => {
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  });
  window.dispatchEvent(new Event("offline-queue-changed"));
}

export function syncKindLabel(kind: SyncKind): string {
  switch (kind) {
    case "note-create":
    case "note-update":
      return "note";
    case "task-create":
    case "task-update":
    case "task-delete":
      return "task";
    case "habit-log":
      return "habit";
    default:
      return "change";
  }
}
