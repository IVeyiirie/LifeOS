"use client";

import {
  STORES,
  deleteFromStore,
  getAllFromStore,
  getFromStore,
  putInStore,
  runOfflineTransaction,
} from "./db";
import type {
  CalendarCacheEntry,
  LocalNote,
  LocalTask,
  OfflineMeta,
  StoredHabitLog,
} from "./types";
import type { Habit } from "@/lib/habits";
import type { DayOverview } from "@/lib/day-engine/schemas";

export async function listLocalNotes(): Promise<LocalNote[]> {
  if (typeof indexedDB === "undefined") return [];
  const notes = await getAllFromStore<LocalNote>(STORES.NOTES);
  return notes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getLocalNote(slug: string): Promise<LocalNote | undefined> {
  return getFromStore<LocalNote>(STORES.NOTES, slug);
}

export async function putLocalNote(note: LocalNote): Promise<void> {
  await putInStore(STORES.NOTES, note);
}

export async function listLocalTasks(): Promise<LocalTask[]> {
  if (typeof indexedDB === "undefined") return [];
  const tasks = await getAllFromStore<LocalTask>(STORES.TASKS);
  return tasks.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return (b.updated ?? "").localeCompare(a.updated ?? "");
  });
}

export async function getLocalTask(id: string): Promise<LocalTask | undefined> {
  return getFromStore<LocalTask>(STORES.TASKS, id);
}

export async function putLocalTask(task: LocalTask): Promise<void> {
  await putInStore(STORES.TASKS, task);
}

export async function removeLocalTask(id: string): Promise<void> {
  await deleteFromStore(STORES.TASKS, id);
}

export async function replaceLocalTasks(tasks: LocalTask[]): Promise<void> {
  await runOfflineTransaction([STORES.TASKS], "readwrite", async (stores) => {
    const store = stores[STORES.TASKS]!;
    await new Promise<void>((resolve, reject) => {
      const clear = store.clear();
      clear.onsuccess = () => resolve();
      clear.onerror = () => reject(clear.error);
    });
    for (const task of tasks) {
      store.put(task);
    }
  });
}

export async function listLocalHabits(): Promise<Habit[]> {
  return getAllFromStore<Habit>(STORES.HABITS);
}

export async function putLocalHabit(habit: Habit): Promise<void> {
  await putInStore(STORES.HABITS, habit);
}

export async function replaceLocalHabits(habits: Habit[]): Promise<void> {
  await runOfflineTransaction([STORES.HABITS], "readwrite", async (stores) => {
    const store = stores[STORES.HABITS]!;
    await new Promise<void>((resolve, reject) => {
      const clear = store.clear();
      clear.onsuccess = () => resolve();
      clear.onerror = () => reject(clear.error);
    });
    for (const habit of habits) {
      store.put(habit);
    }
  });
}

export function habitLogId(date: string, habitSlug: string): string {
  return `${date}:${habitSlug}`;
}

export async function listLocalHabitLogs(): Promise<StoredHabitLog[]> {
  return getAllFromStore<StoredHabitLog>(STORES.HABIT_LOGS);
}

export async function getLocalHabitLog(
  date: string,
  habitSlug: string,
): Promise<StoredHabitLog | undefined> {
  return getFromStore<StoredHabitLog>(STORES.HABIT_LOGS, habitLogId(date, habitSlug));
}

export async function putLocalHabitLog(log: StoredHabitLog): Promise<void> {
  await putInStore(STORES.HABIT_LOGS, log);
}

export async function replaceLocalHabitLogs(logs: StoredHabitLog[]): Promise<void> {
  await runOfflineTransaction([STORES.HABIT_LOGS], "readwrite", async (stores) => {
    const store = stores[STORES.HABIT_LOGS]!;
    await new Promise<void>((resolve, reject) => {
      const clear = store.clear();
      clear.onsuccess = () => resolve();
      clear.onerror = () => reject(clear.error);
    });
    for (const log of logs) {
      store.put(log);
    }
  });
}

export async function replaceLocalNotes(notes: LocalNote[]): Promise<void> {
  await runOfflineTransaction([STORES.NOTES], "readwrite", async (stores) => {
    const store = stores[STORES.NOTES]!;
    await new Promise<void>((resolve, reject) => {
      const clear = store.clear();
      clear.onsuccess = () => resolve();
      clear.onerror = () => reject(clear.error);
    });
    for (const note of notes) {
      store.put(note);
    }
  });
}

export async function getLocalDayOverview(): Promise<DayOverview | null> {
  const row = await getFromStore<{ key: string; overview: DayOverview }>(
    STORES.DAY_OVERVIEW,
    "current",
  );
  return row?.overview ?? null;
}

export async function putLocalDayOverview(overview: DayOverview): Promise<void> {
  await putInStore(STORES.DAY_OVERVIEW, { key: "current", overview });
}

export async function getLocalCalendarCache(
  start: string,
  end: string,
): Promise<CalendarCacheEntry | undefined> {
  return getFromStore<CalendarCacheEntry>(STORES.CALENDAR, `${start}:${end}`);
}

export async function putLocalCalendarCache(entry: CalendarCacheEntry): Promise<void> {
  await putInStore(STORES.CALENDAR, entry);
}

export async function getOfflineMeta(): Promise<OfflineMeta> {
  const meta = await getFromStore<OfflineMeta>(STORES.META, "meta");
  return meta ?? { key: "meta", lastHydratedAt: null, lastSyncedAt: null };
}

export async function updateOfflineMeta(
  patch: Partial<Pick<OfflineMeta, "lastHydratedAt" | "lastSyncedAt">>,
): Promise<void> {
  const current = await getOfflineMeta();
  await putInStore(STORES.META, { ...current, ...patch });
}

export async function hasOfflineData(): Promise<boolean> {
  const [notes, tasks] = await Promise.all([listLocalNotes(), listLocalTasks()]);
  return notes.length > 0 || tasks.length > 0;
}
