import type { Habit, HabitLog } from "@/lib/habits";
import type { Task } from "@/lib/tasks";
import type { NoteFile, NoteFileSummary } from "@/lib/notes/fs";
import type { DayOverview } from "@/lib/day-engine/schemas";
import type { CalendarEvent } from "@/lib/calendar/types";

export type SyncKind =
  | "note-create"
  | "note-update"
  | "task-create"
  | "task-update"
  | "task-delete"
  | "habit-log";

export type SyncQueueEntry = {
  id: string;
  kind: SyncKind;
  entityKey: string;
  url: string;
  method: "POST" | "PUT" | "DELETE";
  body: Record<string, unknown>;
  /** Client id for entities created offline before server assigns one. */
  localId?: string;
  updatedAt: number;
};

export type LocalNote = NoteFile & { _localSlug?: string; _pending?: boolean };

export type LocalTask = Task & { _pendingCreate?: boolean };

export type StoredHabitLog = HabitLog & { id: string };

export type CalendarCacheEntry = {
  key: string;
  start: string;
  end: string;
  events: CalendarEvent[];
  countsByDate: Record<string, number>;
  cachedAt: number;
};

export type OfflineMeta = {
  key: "meta";
  lastHydratedAt: number | null;
  lastSyncedAt: number | null;
};

export type HydratePayload = {
  notes: NoteFile[];
  habits: Habit[];
  habitLogs: StoredHabitLog[];
  tasks: Task[];
  dayOverview: DayOverview | null;
};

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
  | { ok: false; queued: true; note?: { slug: string; title: string; content?: string } }
  | { ok: false; queued: false; status?: number };

export type PendingNoteDraft = {
  id: string;
  slug?: string;
  title: string;
  content: string;
  method: "POST" | "PUT";
  updatedAt: number;
};

export type { NoteFileSummary, Habit, Task, DayOverview };
