"use client";

import type { CalendarEvent } from "@/lib/calendar/types";
import type { LocalTask } from "./types";
import { listLocalHabitLogs, listLocalHabits, listLocalTasks } from "./local-store";

/** Build a minimal calendar view from locally mirrored tasks and habit logs. */
export async function buildLocalCalendar(
  start: string,
  end: string,
): Promise<{ start: string; end: string; events: CalendarEvent[]; countsByDate: Record<string, number> }> {
  const [tasks, habits, logs] = await Promise.all([
    listLocalTasks(),
    listLocalHabits(),
    listLocalHabitLogs(),
  ]);

  const habitTitles = new Map(habits.map((h) => [h.slug, h.title]));
  const events: CalendarEvent[] = [];
  const countsByDate: Record<string, number> = {};

  function inRange(date: string): boolean {
    return date >= start && date <= end;
  }

  function addEvent(event: CalendarEvent): void {
    if (!inRange(event.date)) return;
    events.push(event);
    countsByDate[event.date] = (countsByDate[event.date] ?? 0) + 1;
  }

  for (const task of tasks) {
    if (task.dueDate && inRange(task.dueDate)) {
      addEvent({
        id: `task:${task.id}`,
        entityType: "task",
        kind: "due",
        date: task.dueDate,
        title: task.title,
        subtitle: task.completed ? "Completed" : "Due",
        href: "/dashboard/tasks",
        completed: task.completed,
      });
    }
  }

  for (const log of logs) {
    if (!log.completed || !inRange(log.date)) continue;
    addEvent({
      id: `habit:${log.habitSlug}:${log.date}`,
      entityType: "habit",
      kind: "logged",
      date: log.date,
      title: habitTitles.get(log.habitSlug) ?? log.habitSlug,
      subtitle: "Habit logged",
      href: "/dashboard/habits",
      completed: true,
    });
  }

  events.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));

  return { start, end, events, countsByDate };
}

export function mergeTaskIntoCalendarEvents(
  events: CalendarEvent[],
  task: LocalTask,
  start: string,
  end: string,
): CalendarEvent[] {
  if (!task.dueDate || task.dueDate < start || task.dueDate > end) {
    return events.filter((e) => e.id !== `task:${task.id}`);
  }

  const without = events.filter((e) => e.id !== `task:${task.id}`);
  without.push({
    id: `task:${task.id}`,
    entityType: "task",
    kind: "due",
    date: task.dueDate,
    title: task.title,
    subtitle: task.completed ? "Completed" : "Due",
    href: "/dashboard/tasks",
    completed: task.completed,
  });
  return without.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}
