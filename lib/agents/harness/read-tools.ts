import { searchNotes } from "@/lib/search/fulltext";
import { readNoteFile } from "@/lib/notes";
import { listTasks } from "@/lib/tasks/fs";
import { getCalendarEvents } from "@/lib/calendar";
import { todayLocalDateKey, weekBoundsContaining } from "@/lib/dates/local";

export type HarnessReadToolName =
  | "search_notes"
  | "get_note"
  | "list_open_tasks"
  | "get_calendar_events";

export type HarnessReadToolCall = {
  name: HarnessReadToolName;
  args: Record<string, unknown>;
};

export type HarnessReadToolResult = {
  name: HarnessReadToolName;
  ok: boolean;
  data?: unknown;
  error?: string;
};

export async function executeReadTool(
  call: HarnessReadToolCall,
): Promise<HarnessReadToolResult> {
  try {
    switch (call.name) {
      case "search_notes": {
        const query = String(call.args.query ?? "").trim();
        if (!query) return { name: call.name, ok: false, error: "query required" };
        const limit = Math.min(Number(call.args.limit) || 5, 10);
        const { results } = await searchNotes(query, limit);
        return {
          name: call.name,
          ok: true,
          data: results.map((r) => ({
            slug: r.slug,
            title: r.title,
            snippet: r.snippet,
            score: r.score,
          })),
        };
      }
      case "get_note": {
        const slug = String(call.args.slug ?? "").trim();
        if (!slug) return { name: call.name, ok: false, error: "slug required" };
        const note = await readNoteFile(slug);
        if (!note) return { name: call.name, ok: false, error: "note not found" };
        return {
          name: call.name,
          ok: true,
          data: {
            slug: note.slug,
            title: note.title,
            preview: note.content.slice(0, 1500),
            updatedAt: note.updatedAt,
          },
        };
      }
      case "list_open_tasks": {
        const limit = Math.min(Number(call.args.limit) || 10, 20);
        const tasks = (await listTasks())
          .filter((t) => !t.completed)
          .slice(0, limit)
          .map((t) => ({
            id: t.id,
            title: t.title,
            priority: t.priority,
            dueDate: t.dueDate,
            goalSlug: t.goalSlug,
          }));
        return { name: call.name, ok: true, data: tasks };
      }
      case "get_calendar_events": {
        const today = todayLocalDateKey();
        const start = String(call.args.start ?? weekBoundsContaining(today).start).trim();
        const end = String(call.args.end ?? weekBoundsContaining(today).end).trim();
        const limit = Math.min(Number(call.args.limit) || 25, 40);
        const events = await getCalendarEvents(start, end);
        return {
          name: call.name,
          ok: true,
          data: {
            start,
            end,
            events: events.slice(0, limit).map((e) => ({
              date: e.date,
              type: e.entityType,
              kind: e.kind,
              title: e.title,
              subtitle: e.subtitle,
              href: e.href,
              completed: e.completed,
            })),
            total: events.length,
          },
        };
      }
      default:
        return { name: call.name, ok: false, error: "unknown tool" };
    }
  } catch (error) {
    return {
      name: call.name,
      ok: false,
      error: error instanceof Error ? error.message : "tool failed",
    };
  }
}

export async function executeReadTools(
  calls: HarnessReadToolCall[],
): Promise<HarnessReadToolResult[]> {
  const limited = calls.slice(0, 3);
  return Promise.all(limited.map(executeReadTool));
}
