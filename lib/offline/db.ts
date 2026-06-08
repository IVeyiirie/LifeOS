"use client";

export const DB_NAME = "life-os-offline";
export const DB_VERSION = 2;

export const STORES = {
  NOTES: "notes",
  TASKS: "tasks",
  HABITS: "habits",
  HABIT_LOGS: "habit-logs",
  DAY_OVERVIEW: "day-overview",
  CALENDAR: "calendar-cache",
  SYNC_QUEUE: "sync-queue",
  NOTE_DRAFTS: "note-drafts",
  META: "meta",
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

function upgradeDb(db: IDBDatabase): void {
  if (!db.objectStoreNames.contains(STORES.NOTES)) {
    const notes = db.createObjectStore(STORES.NOTES, { keyPath: "slug" });
    notes.createIndex("updatedAt", "updatedAt", { unique: false });
  }
  if (!db.objectStoreNames.contains(STORES.TASKS)) {
    db.createObjectStore(STORES.TASKS, { keyPath: "id" });
  }
  if (!db.objectStoreNames.contains(STORES.HABITS)) {
    db.createObjectStore(STORES.HABITS, { keyPath: "slug" });
  }
  if (!db.objectStoreNames.contains(STORES.HABIT_LOGS)) {
    db.createObjectStore(STORES.HABIT_LOGS, { keyPath: "id" });
  }
  if (!db.objectStoreNames.contains(STORES.DAY_OVERVIEW)) {
    db.createObjectStore(STORES.DAY_OVERVIEW, { keyPath: "key" });
  }
  if (!db.objectStoreNames.contains(STORES.CALENDAR)) {
    db.createObjectStore(STORES.CALENDAR, { keyPath: "key" });
  }
  if (!db.objectStoreNames.contains(STORES.SYNC_QUEUE)) {
    const queue = db.createObjectStore(STORES.SYNC_QUEUE, { keyPath: "id" });
    queue.createIndex("entityKey", "entityKey", { unique: false });
    queue.createIndex("updatedAt", "updatedAt", { unique: false });
  }
  if (!db.objectStoreNames.contains(STORES.META)) {
    db.createObjectStore(STORES.META, { keyPath: "key" });
  }
  if (!db.objectStoreNames.contains(STORES.NOTE_DRAFTS)) {
    const drafts = db.createObjectStore(STORES.NOTE_DRAFTS, { keyPath: "id" });
    drafts.createIndex("slug", "slug", { unique: false });
    drafts.createIndex("updatedAt", "updatedAt", { unique: false });
  }
}

export function openOfflineDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB unavailable"));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
      req.onupgradeneeded = () => {
        upgradeDb(req.result);
      };
      req.onsuccess = () => resolve(req.result);
    });
  }
  return dbPromise;
}

export async function runOfflineTransaction<T>(
  storeNames: string | string[],
  mode: IDBTransactionMode,
  fn: (stores: Record<string, IDBObjectStore>) => Promise<T>,
): Promise<T> {
  const db = await openOfflineDb();
  const names = Array.isArray(storeNames) ? storeNames : [storeNames];

  return new Promise((resolve, reject) => {
    const tx = db.transaction(names, mode);
    const stores: Record<string, IDBObjectStore> = {};
    for (const name of names) {
      stores[name] = tx.objectStore(name);
    }

    fn(stores)
      .then((result) => {
        tx.oncomplete = () => resolve(result);
      })
      .catch(reject);

    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
  });
}

export async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  return runOfflineTransaction(storeName, "readonly", (stores) => {
    const req = stores[storeName]!.getAll();
    return new Promise<T[]>((resolve, reject) => {
      req.onsuccess = () => resolve(req.result as T[]);
      req.onerror = () => reject(req.error);
    });
  });
}

export async function putInStore<T>(storeName: string, value: T): Promise<void> {
  await runOfflineTransaction(storeName, "readwrite", async (stores) => {
    stores[storeName]!.put(value);
  });
}

export async function deleteFromStore(storeName: string, key: IDBValidKey): Promise<void> {
  await runOfflineTransaction(storeName, "readwrite", async (stores) => {
    stores[storeName]!.delete(key);
  });
}

export async function getFromStore<T>(storeName: string, key: IDBValidKey): Promise<T | undefined> {
  return runOfflineTransaction(storeName, "readonly", (stores) => {
    const req = stores[storeName]!.get(key);
    return new Promise<T | undefined>((resolve, reject) => {
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
  });
}
