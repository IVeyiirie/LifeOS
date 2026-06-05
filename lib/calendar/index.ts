import { readdir } from "node:fs/promises";
import path from "node:path";
import { existsSync, readdirSync } from "node:fs";

import { listNoteFiles } from "@/lib/notes/fs";
import { listGoals } from "@/lib/goals/fs";
import { listTasks } from "@/lib/tasks/fs";
import { getLog, listHabits } from "@/lib/habits/fs";
import { listCards } from "@/lib/flashcards/fs";
import { listInboxItems } from "@/lib/inbox/fs";
import { listRoutines } from "@/lib/routines/fs";
import { readDayProgress } from "@/lib/day-engine/fs";

import type { CalendarEvent } from "./types";
import { inDateRange, toLocalDateKey } from "@/lib/dates/local";

export type { CalendarEvent, CalendarResponse } from "./types";
export { todayLocalDateKey as todayKey, localMonthBounds as monthBounds, addLocalMonths as addMonths } from "@/lib/dates/local";

function pushEvent(events: CalendarEvent[], event: CalendarEvent): void {
  events.push(event);
}

function habitLogsRoot(): string {
  const habitsRoot = process.env.HABITS_PATH ?? path.join(process.cwd(), "data", "habits");
  return path.join(habitsRoot, "logs");
}

function dayEngineDir(): string {
  return path.join(process.cwd(), "data", "day-engine");
}

async function habitLogsInRange(start: string, end: string): Promise<CalendarEvent[]> {
  const events: CalendarEvent[] = [];
  const habits = await listHabits();
  const titleBySlug = new Map(habits.map((h) => [h.slug, h.title]));

  let files: string[];
  try {
    files = await readdir(habitLogsRoot());
  } catch {
    return events;
  }

  for (const file of files.filter((f) => f.endsWith(".md"))) {
    const dateKey = file.replace(/\.md$/, "");
    if (!inDateRange(dateKey, start, end)) continue;

    const logs = await getLog(dateKey);
    for (const log of logs) {
      if (!log.completed) continue;
      pushEvent(events, {
        id: `habit:${log.habitSlug}:${dateKey}`,
        entityType: "habit",
        kind: "logged",
        date: dateKey,
        title: titleBySlug.get(log.habitSlug) ?? log.habitSlug,
        subtitle: log.note || "Habit logged",
        href: "/dashboard/habits",
        completed: true,
      });
    }
  }

  return events;
}

function routineEventsInRange(
  start: string,
  end: string,
  routineNames: Map<string, string>,
): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  const dir = dayEngineDir();
  if (!existsSync(dir)) return events;

  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const dateKey = file.replace(/\.json$/, "");
    if (!inDateRange(dateKey, start, end)) continue;

    const progress = readDayProgress(dateKey);
    for (const routineId of progress.completedRoutineIds) {
      pushEvent(events, {
        id: `routine:${routineId}:${dateKey}`,
        entityType: "routine",
        kind: "logged",
        date: dateKey,
        title: routineNames.get(routineId) ?? "Routine",
        subtitle: "Completed",
        href: "/dashboard/routines",
        completed: true,
      });
    }
  }

  return events;
}

export async function getCalendarEvents(
  start: string,
  end: string,
): Promise<CalendarEvent[]> {
  const events: CalendarEvent[] = [];

  const [notes, goals, tasks, cards, inbox, routines] = await Promise.all([
    listNoteFiles(),
    listGoals(),
    listTasks(),
    listCards(),
    Promise.resolve(listInboxItems()),
    listRoutines(),
  ]);

  const routineNames = new Map(routines.map((r) => [r.id, r.name]));

  for (const task of tasks) {
    const due = toLocalDateKey(task.dueDate);
    if (due && inDateRange(due, start, end)) {
      pushEvent(events, {
        id: `task:due:${task.id}`,
        entityType: "task",
        kind: "due",
        date: due,
        title: task.title,
        subtitle: task.completed ? "Completed" : "Due",
        href: "/dashboard/tasks",
        completed: task.completed,
      });
    }
  }

  for (const goal of goals) {
    const target = toLocalDateKey(goal.targetDate);
    if (target && inDateRange(target, start, end)) {
      pushEvent(events, {
        id: `goal:target:${goal.slug}`,
        entityType: "goal",
        kind: "target",
        date: target,
        title: goal.title,
        subtitle: "Goal target date",
        href: `/dashboard/goals/${goal.slug}`,
        completed: goal.status === "completed",
      });
    }

    for (const milestone of goal.milestones ?? []) {
      const msDue = toLocalDateKey(milestone.dueDate);
      if (!msDue || !inDateRange(msDue, start, end)) continue;
      pushEvent(events, {
        id: `milestone:${goal.slug}:${milestone.id}`,
        entityType: "milestone",
        kind: "due",
        date: msDue,
        title: milestone.title,
        subtitle: goal.title,
        href: `/dashboard/goals/${goal.slug}`,
        completed: milestone.completed,
      });
    }
  }

  for (const card of cards) {
    const due = toLocalDateKey(card.due);
    if (due && inDateRange(due, start, end)) {
      pushEvent(events, {
        id: `flashcard:due:${card.id}`,
        entityType: "flashcard",
        kind: "scheduled",
        date: due,
        title: card.front.slice(0, 80),
        subtitle: `Review · ${card.deck}`,
        href: "/dashboard/flashcards/review",
      });
    }
  }

  for (const note of notes) {
    const updated = toLocalDateKey(note.updatedAt);
    if (updated && inDateRange(updated, start, end)) {
      pushEvent(events, {
        id: `note:updated:${note.slug}`,
        entityType: "note",
        kind: "updated",
        date: updated,
        datetime: note.updatedAt,
        title: note.title,
        subtitle: "Note updated",
        href: `/dashboard/notes/${note.slug}`,
      });
    }
  }

  for (const item of inbox) {
    const captured = toLocalDateKey(item.capturedAt);
    if (captured && inDateRange(captured, start, end)) {
      pushEvent(events, {
        id: `inbox:${item.id}`,
        entityType: "inbox",
        kind: "captured",
        date: captured,
        datetime: item.capturedAt,
        title: item.text.slice(0, 80),
        subtitle: item.status === "pending" ? "Inbox capture" : `Inbox · ${item.status}`,
        href: "/dashboard/inbox",
      });
    }
  }

  const habitEvents = await habitLogsInRange(start, end);
  events.push(...habitEvents);

  events.push(...routineEventsInRange(start, end, routineNames));

  events.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.title.localeCompare(b.title);
  });

  return events;
}

export function summarizeByDate(events: CalendarEvent[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const event of events) {
    counts[event.date] = (counts[event.date] ?? 0) + 1;
  }
  return counts;
}

export async function getCalendarResponse(
  start: string,
  end: string,
): Promise<{ start: string; end: string; events: CalendarEvent[]; countsByDate: Record<string, number> }> {
  const events = await getCalendarEvents(start, end);
  return {
    start,
    end,
    events,
    countsByDate: summarizeByDate(events),
  };
}
