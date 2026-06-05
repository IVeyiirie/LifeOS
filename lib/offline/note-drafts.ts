"use client";

/** IndexedDB queue for note saves when the server is unreachable. */

export type PendingNoteDraft = {
  id: string;
  slug?: string;
  title: string;
  content: string;
  method: "POST" | "PUT";
  updatedAt: number;
};

const DB_NAME = "life-os-offline";
const DB_VERSION = 1;
const STORE = "note-drafts";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "id" });
        store.createIndex("slug", "slug", { unique: false });
        store.createIndex("updatedAt", "updatedAt", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
}

function runTransaction<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const store = tx.objectStore(STORE);
        const req = fn(store);
        req.onerror = () => reject(req.error ?? new Error("IndexedDB request failed"));
        req.onsuccess = () => resolve(req.result as T);
        tx.oncomplete = () => db.close();
        tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
      }),
  );
}

export async function listPendingNoteDrafts(): Promise<PendingNoteDraft[]> {
  if (typeof indexedDB === "undefined") return [];
  const drafts = await runTransaction("readonly", (store) => store.getAll());
  return (drafts as PendingNoteDraft[]).sort((a, b) => a.updatedAt - b.updatedAt);
}

export async function countPendingNoteDrafts(): Promise<number> {
  const drafts = await listPendingNoteDrafts();
  return drafts.length;
}

export async function queueNoteDraft(input: {
  id?: string;
  slug?: string;
  title: string;
  content: string;
  method: "POST" | "PUT";
}): Promise<PendingNoteDraft> {
  const existing = await listPendingNoteDrafts();
  const match = input.slug
    ? existing.find((d) => d.slug === input.slug)
    : existing.find((d) => !d.slug && d.title === input.title);

  const draft: PendingNoteDraft = {
    id: match?.id ?? input.id ?? crypto.randomUUID(),
    slug: input.slug,
    title: input.title,
    content: input.content,
    method: input.slug ? "PUT" : input.method,
    updatedAt: Date.now(),
  };

  await runTransaction("readwrite", (store) => store.put(draft));
  return draft;
}

export async function removeNoteDraft(id: string): Promise<void> {
  await runTransaction("readwrite", (store) => store.delete(id));
}

export type NoteSaveSyncStep = {
  store: string;
  ok: boolean;
  message?: string;
};

export type NoteSaveResult =
  | {
      ok: true;
      note: { slug: string; title: string; content?: string };
      sync?: NoteSaveSyncStep[];
      fromQueue?: boolean;
    }
  | { ok: false; queued: true }
  | { ok: false; queued: false; status?: number };

export async function saveNoteOnline(input: {
  slug?: string;
  title: string;
  content: string;
  isEdit: boolean;
  /** When flushing the queue, do not re-enqueue on network failure. */
  skipQueue?: boolean;
}): Promise<NoteSaveResult> {
  const isEdit = input.isEdit && Boolean(input.slug);
  const url = isEdit && input.slug ? `/api/notes/${input.slug}` : "/api/notes";
  const method = isEdit ? "PUT" : "POST";

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: input.title.trim(), content: input.content }),
    });

    if (!res.ok) {
      return { ok: false, queued: false, status: res.status };
    }

    const data = (await res.json()) as {
      note?: { slug: string; title: string; content?: string };
      sync?: NoteSaveSyncStep[];
    };

    if (!data.note?.slug) {
      return { ok: false, queued: false, status: res.status };
    }

    return { ok: true, note: data.note, sync: data.sync };
  } catch {
    if (!input.skipQueue) {
      await queueNoteDraft({
        slug: input.slug,
        title: input.title.trim(),
        content: input.content,
        method: isEdit ? "PUT" : "POST",
      });
    }
    return { ok: false, queued: true };
  }
}

export async function flushPendingNoteDrafts(): Promise<{
  synced: number;
  failed: number;
  remaining: number;
}> {
  if (typeof indexedDB === "undefined") {
    return { synced: 0, failed: 0, remaining: 0 };
  }

  const drafts = await listPendingNoteDrafts();
  let synced = 0;
  let failed = 0;

  for (const draft of drafts) {
    const result = await saveNoteOnline({
      slug: draft.slug,
      title: draft.title,
      content: draft.content,
      isEdit: draft.method === "PUT" && Boolean(draft.slug),
      skipQueue: true,
    });

    if (result.ok) {
      await removeNoteDraft(draft.id);
      synced += 1;
    } else if (result.queued) {
      failed += 1;
      break;
    } else {
      failed += 1;
    }
  }

  const remaining = await countPendingNoteDrafts();
  return { synced, failed, remaining };
}
