"use client";

import { canReachServer } from "./connectivity";
import {
  getLocalNote,
  getLocalTask,
  habitLogId,
  listLocalNotes,
  listLocalTasks,
  putLocalDayOverview,
  putLocalCalendarCache,
  putLocalHabitLog,
  putLocalNote,
  putLocalTask,
  removeLocalTask,
  replaceLocalHabitLogs,
  replaceLocalHabits,
  replaceLocalNotes,
  replaceLocalTasks,
  updateOfflineMeta,
} from "./local-store";
import { enqueueSync, listSyncQueue, removeSyncEntry } from "./sync-queue";
import type {
  LocalNote,
  LocalTask,
  NoteSaveResult,
  NoteSaveSyncStep,
  StoredHabitLog,
} from "./types";
import type { HabitLog } from "@/lib/habits";
import type { Task } from "@/lib/tasks";
import type { DayOverview } from "@/lib/day-engine/schemas";

function nowIso(): string {
  return new Date().toISOString();
}

function tempNoteSlug(): string {
  return `draft-${crypto.randomUUID().slice(0, 8)}`;
}

export async function saveNote(input: {
  slug?: string;
  title: string;
  content: string;
  isEdit: boolean;
  skipQueue?: boolean;
}): Promise<NoteSaveResult> {
  const title = input.title.trim();
  const isEdit = input.isEdit && Boolean(input.slug);
  const serverSlug = input.slug;
  const localSlug = serverSlug ?? tempNoteSlug();
  const isServerEdit = isEdit && Boolean(serverSlug) && !serverSlug!.startsWith("draft-");

  const localNote: LocalNote = {
    slug: localSlug,
    title,
    content: input.content,
    updatedAt: nowIso(),
    _pending: !isServerEdit,
  };

  await putLocalNote(localNote);

  const online = await canReachServer();
  if (!online) {
    if (input.skipQueue) {
      return { ok: false, queued: true, note: { slug: localSlug, title, content: input.content } };
    }
    await enqueueSync({
      kind: isServerEdit ? "note-update" : "note-create",
      entityKey: localSlug,
      url: isServerEdit ? `/api/notes/${serverSlug}` : "/api/notes",
      method: isServerEdit ? "PUT" : "POST",
      body: { title, content: input.content },
    });
    return { ok: false, queued: true, note: { slug: localSlug, title, content: input.content } };
  }

  const url = isServerEdit ? `/api/notes/${serverSlug}` : "/api/notes";
  const method = isServerEdit ? "PUT" : "POST";

  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content: input.content }),
    });

    if (!res.ok) {
      if (!input.skipQueue) {
        await enqueueSync({
          kind: isServerEdit ? "note-update" : "note-create",
          entityKey: localSlug,
          url,
          method,
          body: { title, content: input.content },
        });
        return { ok: false, queued: true, note: { slug: localSlug, title, content: input.content } };
      }
      return { ok: false, queued: false, status: res.status };
    }

    const data = (await res.json()) as {
      note?: { slug: string; title: string; content?: string };
      sync?: NoteSaveSyncStep[];
    };

    if (!data.note?.slug) {
      return { ok: false, queued: false, status: res.status };
    }

    if (localSlug !== data.note.slug) {
      await removeLocalNoteBySlug(localSlug);
    }

    await putLocalNote({
      slug: data.note.slug,
      title: data.note.title,
      content: data.note.content ?? input.content,
      updatedAt: nowIso(),
    });

    return { ok: true, note: data.note, sync: data.sync };
  } catch {
    if (!input.skipQueue) {
      await enqueueSync({
        kind: isServerEdit ? "note-update" : "note-create",
        entityKey: localSlug,
        url,
        method,
        body: { title, content: input.content },
      });
      return { ok: false, queued: true, note: { slug: localSlug, title, content: input.content } };
    }
    return { ok: false, queued: true, note: { slug: localSlug, title, content: input.content } };
  }
}

async function removeLocalNoteBySlug(slug: string): Promise<void> {
  const { deleteFromStore, STORES } = await import("./db");
  await deleteFromStore(STORES.NOTES, slug);
}

export async function createTaskOffline(input: {
  title: string;
  description?: string;
  priority?: Task["priority"];
  dueDate?: string;
  goalSlug?: string;
  noteSlug?: string;
}): Promise<LocalTask> {
  const id = crypto.randomUUID();
  const task: LocalTask = {
    id,
    title: input.title.trim(),
    description: input.description ?? "",
    completed: false,
    priority: input.priority ?? "medium",
    dueDate: input.dueDate,
    goalSlug: input.goalSlug,
    noteSlug: input.noteSlug,
    created: nowIso(),
    updated: nowIso(),
    _pendingCreate: true,
  };

  await putLocalTask(task);

  const online = await canReachServer();
  if (online) {
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: task.title,
          description: task.description,
          priority: task.priority,
          dueDate: task.dueDate,
          goalSlug: task.goalSlug,
          noteSlug: task.noteSlug,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { task: Task };
        await removeLocalTask(id);
        const synced = { ...data.task, _pendingCreate: false };
        await putLocalTask(synced);
        return synced;
      }
    } catch {
      // fall through to queue
    }
  }

  await enqueueSync({
    kind: "task-create",
    entityKey: id,
    localId: id,
    url: "/api/tasks",
    method: "POST",
    body: {
      title: task.title,
      description: task.description,
      priority: task.priority,
      dueDate: task.dueDate,
      goalSlug: task.goalSlug,
      noteSlug: task.noteSlug,
    },
  });

  return task;
}

export async function updateTaskOffline(
  id: string,
  patch: Partial<Task>,
): Promise<LocalTask | null> {
  const existing = await getLocalTask(id);
  if (!existing) return null;

  const updated: LocalTask = {
    ...existing,
    ...patch,
    id: existing.id,
    created: existing.created,
    updated: nowIso(),
  };
  await putLocalTask(updated);

  const online = await canReachServer();
  if (online && !existing._pendingCreate) {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = (await res.json()) as { task: Task };
        const synced = { ...data.task, _pendingCreate: false };
        await putLocalTask(synced);
        return synced;
      }
    } catch {
      // queue below
    }
  }

  if (existing._pendingCreate) {
    await enqueueSync({
      kind: "task-create",
      entityKey: id,
      localId: id,
      url: "/api/tasks",
      method: "POST",
      body: {
        title: updated.title,
        description: updated.description,
        priority: updated.priority,
        dueDate: updated.dueDate,
        goalSlug: updated.goalSlug,
        noteSlug: updated.noteSlug,
        completed: updated.completed,
      },
    });
  } else {
    await enqueueSync({
      kind: "task-update",
      entityKey: id,
      url: `/api/tasks/${id}`,
      method: "PUT",
      body: {
        title: updated.title,
        description: updated.description,
        completed: updated.completed,
        priority: updated.priority,
        dueDate: updated.dueDate,
        goalSlug: updated.goalSlug,
        noteSlug: updated.noteSlug,
      },
    });
  }

  return updated;
}

export async function deleteTaskOffline(id: string): Promise<boolean> {
  const existing = await getLocalTask(id);
  if (!existing) return false;

  await removeLocalTask(id);

  if (existing._pendingCreate) {
    const queue = await listSyncQueue();
    const pending = queue.find((e) => e.localId === id && e.kind === "task-create");
    if (pending) await removeSyncEntry(pending.id);
    return true;
  }

  const online = await canReachServer();
  if (online) {
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      if (res.ok) return true;
    } catch {
      // queue
    }
  }

  await enqueueSync({
    kind: "task-delete",
    entityKey: id,
    url: `/api/tasks/${id}`,
    method: "DELETE",
    body: {},
  });
  return true;
}

export async function logHabitOffline(input: {
  habitSlug: string;
  date: string;
  completed: boolean;
  count?: number;
  mood?: number;
}): Promise<StoredHabitLog> {
  const log: StoredHabitLog = {
    id: habitLogId(input.date, input.habitSlug),
    date: input.date,
    habitSlug: input.habitSlug,
    completed: input.completed,
    count: input.count ?? 1,
    note: "",
    mood: input.mood,
  };

  await putLocalHabitLog(log);

  const body: Record<string, unknown> = {
    date: input.date,
    completed: input.completed,
    count: input.count ?? 1,
  };
  if (input.mood != null) body.mood = input.mood;

  const online = await canReachServer();
  if (online) {
    try {
      const res = await fetch(`/api/habits/${input.habitSlug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) return log;
    } catch {
      // queue
    }
  }

  await enqueueSync({
    kind: "habit-log",
    entityKey: log.id,
    url: `/api/habits/${input.habitSlug}`,
    method: "POST",
    body,
  });

  return log;
}

export async function getNoteSummariesForAutocomplete(): Promise<
  { slug: string; title: string }[]
> {
  const notes = await listLocalNotes();
  if (notes.length > 0) {
    return notes.map((n) => ({ slug: n.slug, title: n.title }));
  }
  try {
    const res = await fetch("/api/notes/autocomplete");
    if (res.ok) {
      const data = (await res.json()) as { notes?: { slug: string; title: string }[] };
      return data.notes ?? [];
    }
  } catch {
    // ignore
  }
  return [];
}

export async function hydrateOfflineMirror(): Promise<boolean> {
  const online = await canReachServer(true);
  if (!online) return false;

  try {
    const [notesRes, habitsRes, tasksRes, dayRes] = await Promise.all([
      fetch("/api/notes"),
      fetch("/api/habits"),
      fetch("/api/tasks"),
      fetch("/api/day-engine"),
    ]);

    if (notesRes.ok) {
      const data = (await notesRes.json()) as { notes?: { slug: string; title: string; updatedAt: string }[] };
      const summaries = data.notes ?? [];
      const fullNotes: LocalNote[] = [];
      for (const summary of summaries.slice(0, 200)) {
        try {
          const noteRes = await fetch(`/api/notes/${summary.slug}`);
          if (noteRes.ok) {
            const noteData = (await noteRes.json()) as { note: LocalNote };
            fullNotes.push(noteData.note);
          }
        } catch {
          fullNotes.push({ ...summary, content: "" });
        }
      }
      await replaceLocalNotes(fullNotes);
    }

    if (habitsRes.ok) {
      const data = (await habitsRes.json()) as { habits?: import("@/lib/habits").Habit[] };
      const habits = data.habits ?? [];
      await replaceLocalHabits(habits);

      const logs: StoredHabitLog[] = [];
      for (const habit of habits) {
        try {
          const logRes = await fetch(`/api/habits/${habit.slug}`);
          if (logRes.ok) {
            const logData = (await logRes.json()) as { todayLog?: HabitLog | null };
            if (logData.todayLog) {
              logs.push({
                ...logData.todayLog,
                id: habitLogId(logData.todayLog.date, logData.todayLog.habitSlug),
              });
            }
          }
        } catch {
          // skip
        }
      }
      await replaceLocalHabitLogs(logs);
    }

    if (tasksRes.ok) {
      const data = (await tasksRes.json()) as { tasks?: Task[] };
      await replaceLocalTasks((data.tasks ?? []).map((t) => ({ ...t, _pendingCreate: false })));
    }

    if (dayRes.ok) {
      const overview = (await dayRes.json()) as DayOverview;
      await putLocalDayOverview(overview);
    }

    const month = new Date();
    const start = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-01`;
    const endDate = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    const end = endDate.toISOString().split("T")[0]!;
    try {
      const calRes = await fetch(`/api/calendar?start=${start}&end=${end}`);
      if (calRes.ok) {
        const cal = await calRes.json();
        await putLocalCalendarCache({
          key: `${start}:${end}`,
          start: cal.start,
          end: cal.end,
          events: cal.events,
          countsByDate: cal.countsByDate,
          cachedAt: Date.now(),
        });
      }
    } catch {
      // optional
    }

    await updateOfflineMeta({ lastHydratedAt: Date.now() });
    window.dispatchEvent(new Event("offline-data-hydrated"));
    return true;
  } catch {
    return false;
  }
}

export async function flushOfflineQueue(): Promise<{
  synced: number;
  failed: number;
  remaining: number;
}> {
  const online = await canReachServer(true);
  if (!online) {
    const remaining = (await listSyncQueue()).length;
    return { synced: 0, failed: 0, remaining };
  }

  const entries = await listSyncQueue();
  let synced = 0;
  let failed = 0;

  for (const entry of entries) {
    try {
      const res = await fetch(entry.url, {
        method: entry.method,
        headers: entry.method === "DELETE" ? undefined : { "Content-Type": "application/json" },
        body: entry.method === "DELETE" ? undefined : JSON.stringify(entry.body),
      });

      if (!res.ok) {
        failed += 1;
        break;
      }

      if (entry.kind === "note-create" || entry.kind === "note-update") {
        const data = (await res.json()) as { note?: LocalNote };
        if (data.note?.slug) {
          if (entry.entityKey !== data.note.slug) {
            await removeLocalNoteBySlug(entry.entityKey);
          }
          await putLocalNote(data.note);
        }
      }

      if (entry.kind === "task-create") {
        const data = (await res.json()) as { task: Task };
        if (entry.localId) await removeLocalTask(entry.localId);
        await putLocalTask({ ...data.task, _pendingCreate: false });
      }

      if (entry.kind === "task-update") {
        const data = (await res.json()) as { task: Task };
        await putLocalTask({ ...data.task, _pendingCreate: false });
      }

      if (entry.kind === "task-delete") {
        await removeLocalTask(entry.entityKey);
      }

      await removeSyncEntry(entry.id);
      synced += 1;
    } catch {
      failed += 1;
      break;
    }
  }

  const remaining = (await listSyncQueue()).length;
  if (synced > 0) {
    await updateOfflineMeta({ lastSyncedAt: Date.now() });
    window.dispatchEvent(new Event("offline-queue-flushed"));
    void hydrateOfflineMirror();
  }

  return { synced, failed, remaining };
}

export async function loadTasksWithFallback(initial: Task[]): Promise<LocalTask[]> {
  const local = await listLocalTasks();
  if (local.length > 0) return local;
  if (initial.length > 0) {
    await replaceLocalTasks(initial.map((t) => ({ ...t, _pendingCreate: false })));
    return initial.map((t) => ({ ...t, _pendingCreate: false }));
  }
  const online = await canReachServer();
  if (online) {
    try {
      const res = await fetch("/api/tasks");
      if (res.ok) {
        const data = (await res.json()) as { tasks: Task[] };
        await replaceLocalTasks(data.tasks.map((t) => ({ ...t, _pendingCreate: false })));
        return data.tasks.map((t) => ({ ...t, _pendingCreate: false }));
      }
    } catch {
      // ignore
    }
  }
  return [];
}

export async function loadDayOverviewWithFallback(): Promise<DayOverview | null> {
  const online = await canReachServer();
  if (online) {
    try {
      const res = await fetch("/api/day-engine");
      if (res.ok) {
        const overview = (await res.json()) as DayOverview;
        await putLocalDayOverview(overview);
        return overview;
      }
    } catch {
      // fall through
    }
  }
  const { getLocalDayOverview } = await import("./local-store");
  return getLocalDayOverview();
}

export async function isHabitCompletedToday(habitSlug: string): Promise<boolean> {
  const today = new Date().toISOString().split("T")[0]!;
  const { getLocalHabitLog } = await import("./local-store");
  const log = await getLocalHabitLog(today, habitSlug);
  return Boolean(log?.completed);
}

export { listLocalNotes, listLocalTasks, getLocalNote };
