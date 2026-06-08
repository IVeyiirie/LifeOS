/**
 * Built-in harness read tool implementations.
 * Add new read tools here + registry-builtin.ts + chat-commands SLASH_TOOLS.
 */
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { searchNotes } from "@/lib/search/fulltext";
import { searchMemory } from "@/lib/search/memory";
import { readNoteFile, listNoteFiles } from "@/lib/notes/fs";
import { listTasks, readTask } from "@/lib/tasks/fs";
import { listGoals, readGoal, computeProgress } from "@/lib/goals";
import { listHabits, readHabit, getLog, getStreaks } from "@/lib/habits/fs";
import { getAllMoodTrend } from "@/lib/habits/moods";
import { getCalendarEvents } from "@/lib/calendar";
import { getDayOverview } from "@/lib/day-engine";
import { getDailyReview } from "@/lib/review";
import { listInboxItems } from "@/lib/inbox/fs";
import { getDueCards, listCards, listDecks } from "@/lib/flashcards";
import { listRoutines } from "@/lib/routines/fs";
import { todayLocalDateKey, weekBoundsContaining } from "@/lib/dates/local";
import { queryMemory } from "@/lib/agents/memory";
import { getHarnessToolCatalog } from "./registry";
import { listSkills, loadSkillContent } from "./skills";
import { listInstalledPackages } from "./packages";
import { searchWeb } from "./web-search";
import { resolveReadableHarnessPath } from "./paths";
import { HARNESS_AGENT_ID } from "./types";

export type ReadToolHandler = (
  args: Record<string, unknown>,
) => Promise<unknown>;

function str(args: Record<string, unknown>, key: string): string {
  return String(args[key] ?? "").trim();
}

function num(args: Record<string, unknown>, key: string, fallback: number): number {
  const n = Number(args[key]);
  return Number.isFinite(n) ? n : fallback;
}

async function collectHabitLogs(
  slug: string,
  days: number,
): Promise<{ date: string; completed: boolean; note: string }[]> {
  const logsDir = path.join(
    process.env.HABITS_PATH ?? path.join(process.cwd(), "data", "habits"),
    "logs",
  );
  let files: string[];
  try {
    files = (await readdir(logsDir))
      .filter((f) => f.endsWith(".md"))
      .map((f) => f.replace(/\.md$/, ""))
      .sort()
      .reverse()
      .slice(0, days);
  } catch {
    return [];
  }

  const out: { date: string; completed: boolean; note: string }[] = [];
  for (const date of files) {
    const dayLogs = await getLog(date);
    const match = dayLogs.find((l) => l.habitSlug === slug);
    if (match) {
      out.push({ date, completed: match.completed, note: match.note ?? "" });
    }
  }
  return out;
}

const SEARCH_APP_ROOTS = [
  path.join(process.cwd(), "data"),
  path.join(process.cwd(), "lib", "agents", "harness"),
  path.join(process.cwd(), ".agents", "skills"),
];

async function searchAppPaths(
  query: string,
  limit: number,
): Promise<{ path: string; line: number; text: string }[]> {
  const needle = query.toLowerCase();
  const matches: { path: string; line: number; text: string }[] = [];

  async function scanDir(dir: string, relBase: string): Promise<void> {
    if (matches.length >= limit) return;
    let entries: string[];
    try {
      entries = await readdir(dir, { withFileTypes: true }).then((e) =>
        e.filter((d) => d.isFile() || d.isDirectory()).map((d) => d.name),
      );
    } catch {
      return;
    }

    for (const name of entries) {
      if (matches.length >= limit) break;
      if (name === "node_modules" || name.startsWith(".")) continue;
      const abs = path.join(dir, name);
      const rel = path.join(relBase, name);
      let entryStat;
      try {
        entryStat = await stat(abs);
      } catch {
        continue;
      }
      if (entryStat.isDirectory()) {
        await scanDir(abs, rel);
        continue;
      }
      if (!/\.(md|json|ts|tsx|txt)$/i.test(name)) continue;
      try {
        const content = await readFile(abs, "utf8");
        const lines = content.split("\n");
        for (let i = 0; i < lines.length; i++) {
          if (matches.length >= limit) break;
          if (lines[i]!.toLowerCase().includes(needle)) {
            matches.push({
              path: rel,
              line: i + 1,
              text: lines[i]!.trim().slice(0, 200),
            });
          }
        }
      } catch {
        // skip
      }
    }
  }

  for (const root of SEARCH_APP_ROOTS) {
    await scanDir(root, path.relative(process.cwd(), root));
  }
  return matches;
}

export const BUILTIN_READ_HANDLERS: Record<string, ReadToolHandler> = {
  search_notes: async (args) => {
    const query = str(args, "query");
    if (!query) throw new Error("query required");
    const limit = Math.min(num(args, "limit", 5), 10);
    const { results } = await searchNotes(query, limit);
    return results.map((r) => ({
      slug: r.slug,
      title: r.title,
      snippet: r.snippet,
      score: r.score,
    }));
  },

  semantic_search_notes: async (args) => {
    const query = str(args, "query");
    if (!query) throw new Error("query required");
    const limit = Math.min(num(args, "limit", 5), 10);
    try {
      const { results } = await searchMemory(query, limit, 0);
      return results;
    } catch {
      const { results } = await searchNotes(query, limit);
      return results.map((r) => ({ slug: r.slug, title: r.title, snippet: r.snippet }));
    }
  },

  get_note: async (args) => {
    const slug = str(args, "slug");
    if (!slug) throw new Error("slug required");
    const note = await readNoteFile(slug);
    if (!note) throw new Error("note not found");
    const maxLen = Math.min(num(args, "maxChars", 1500), 8000);
    return {
      slug: note.slug,
      title: note.title,
      preview: note.content.slice(0, maxLen),
      truncated: note.content.length > maxLen,
      updatedAt: note.updatedAt,
    };
  },

  review_notes: async (args) => {
    const limit = Math.min(num(args, "limit", 8), 15);
    const days = Math.min(num(args, "days", 14), 90);
    const cutoff = Date.now() - days * 86_400_000;
    const notes = (await listNoteFiles())
      .filter((n) => new Date(n.updatedAt).getTime() >= cutoff)
      .slice(0, limit);

    const reviewed = await Promise.all(
      notes.map(async (n) => {
        const full = await readNoteFile(n.slug);
        const body = full?.content.replace(/^#\s+.+$/m, "").trim() ?? "";
        return {
          slug: n.slug,
          title: n.title,
          updatedAt: n.updatedAt,
          snippet: body.slice(0, 280).replace(/\n/g, " "),
        };
      }),
    );
    return { count: reviewed.length, notes: reviewed };
  },

  list_recent_notes: async (args) => {
    const limit = Math.min(num(args, "limit", 10), 25);
    return (await listNoteFiles()).slice(0, limit);
  },

  list_open_tasks: async (args) => {
    const limit = Math.min(num(args, "limit", 10), 20);
    return (await listTasks())
      .filter((t) => !t.completed)
      .slice(0, limit)
      .map((t) => ({
        id: t.id,
        title: t.title,
        priority: t.priority,
        dueDate: t.dueDate,
        goalSlug: t.goalSlug,
      }));
  },

  list_all_tasks: async (args) => {
    const limit = Math.min(num(args, "limit", 20), 40);
    const includeCompleted = args.includeCompleted === true;
    let tasks = await listTasks();
    if (!includeCompleted) tasks = tasks.filter((t) => !t.completed);
    return tasks.slice(0, limit);
  },

  get_task: async (args) => {
    const id = str(args, "id");
    if (!id) throw new Error("id required");
    const task = await readTask(id);
    if (!task) throw new Error("task not found");
    return task;
  },

  list_goals: async (args) => {
    const limit = Math.min(num(args, "limit", 10), 20);
    const status = str(args, "status") || "active";
    return (await listGoals())
      .filter((g) => !status || g.status === status)
      .slice(0, limit)
      .map((g) => ({
        slug: g.slug,
        title: g.title,
        status: g.status,
        progress: computeProgress(g),
        targetDate: g.targetDate,
      }));
  },

  get_goal: async (args) => {
    const slug = str(args, "slug");
    if (!slug) throw new Error("slug required");
    const goal = await readGoal(slug);
    if (!goal) throw new Error("goal not found");
    return { ...goal, progress: computeProgress(goal) };
  },

  list_habits: async (args) => {
    const limit = Math.min(num(args, "limit", 10), 20);
    return (await listHabits()).slice(0, limit).map((h) => ({
      slug: h.slug,
      title: h.title,
      frequency: h.frequency,
      target: h.target,
    }));
  },

  get_habit: async (args) => {
    const slug = str(args, "slug");
    if (!slug) throw new Error("slug required");
    const habit = await readHabit(slug);
    if (!habit) throw new Error("habit not found");
    return habit;
  },

  get_habit_logs: async (args) => {
    const slug = str(args, "slug");
    if (!slug) throw new Error("slug required");
    const days = Math.min(num(args, "days", 14), 60);
    return { slug, days, logs: await collectHabitLogs(slug, days) };
  },

  get_habit_streaks: async () => {
    const streaks = await getStreaks();
    return Object.entries(streaks).map(([slug, s]) => ({
      slug,
      current: s.current,
      longest: s.longest,
      total: s.total,
    }));
  },

  get_mood_trends: async (args) => {
    const days = Math.min(num(args, "days", 30), 90);
    return getAllMoodTrend(days);
  },

  get_calendar_events: async (args) => {
    const today = todayLocalDateKey();
    const start = str(args, "start") || weekBoundsContaining(today).start;
    const end = str(args, "end") || weekBoundsContaining(today).end;
    const limit = Math.min(num(args, "limit", 25), 40);
    const events = await getCalendarEvents(start, end);
    return {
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
    };
  },

  get_day_overview: async () => getDayOverview(),

  get_daily_review: async () => {
    const review = await getDailyReview();
    return review;
  },

  list_inbox: async (args) => {
    const status = str(args, "status") as "pending" | "triaged" | "dismissed" | "";
    const limit = Math.min(num(args, "limit", 15), 30);
    const items = listInboxItems(status || undefined);
    return items.slice(0, limit);
  },

  list_due_flashcards: async (args) => {
    const limit = Math.min(num(args, "limit", 15), 30);
    const cards = await getDueCards();
    return cards.slice(0, limit).map((c) => ({
      id: c.id,
      front: c.front,
      deck: c.deck,
      due: c.due,
    }));
  },

  list_flashcard_decks: async () => {
    const decks = await listDecks();
    const counts: Record<string, number> = {};
    for (const c of await listCards()) {
      counts[c.deck] = (counts[c.deck] ?? 0) + 1;
    }
    return decks.map((d) => ({ deck: d, cardCount: counts[d] ?? 0 }));
  },

  list_routines: async () => {
    const routines = await listRoutines();
    return routines.map((r) => ({
      id: r.id,
      name: r.name,
      schedule: r.schedule,
      enabled: r.enabled,
      stepCount: r.steps.length,
    }));
  },

  recall_memories: async (args) => {
    const query = str(args, "query") || "recent insights and goals";
    const limit = Math.min(num(args, "limit", 8), 15);
    const memories = await queryMemory(query, {
      agentId: HARNESS_AGENT_ID,
      limit,
    });
    return memories.map((m) => ({
      type: m.type,
      content: m.content.slice(0, 500),
      timestamp: m.timestamp,
    }));
  },

  search_app: async (args) => {
    const query = str(args, "query");
    if (!query) throw new Error("query required");
    const limit = Math.min(num(args, "limit", 8), 15);
    return searchAppPaths(query, limit);
  },

  read_harness_file: async (args) => {
    const rel = str(args, "path");
    if (!rel) throw new Error("path required");
    const abs = resolveReadableHarnessPath(rel);
    if (!abs) {
      throw new Error(
        "path not allowed — use lib/agents/harness/, data/harness/, or .agents/skills/",
      );
    }
    const content = await readFile(abs, "utf8");
    const max = 20_000;
    return {
      path: rel,
      content: content.length > max ? content.slice(0, max) + "\n\n… [truncated]" : content,
      truncated: content.length > max,
    };
  },

  list_harness_tools: async () => getHarnessToolCatalog(),

  list_skills: async () => listSkills(),

  load_skill: async (args) => {
    const id = str(args, "id");
    if (!id) throw new Error("id required");
    const skill = await loadSkillContent(id);
    if (!skill) throw new Error("skill not found");
    return skill;
  },

  list_packages: async () => listInstalledPackages(),

  web_search: async (args) => {
    const query = str(args, "query");
    if (!query) throw new Error("query required");
    const limit = Math.min(num(args, "limit", 5), 10);
    const data = await searchWeb(query, limit);
    return {
      ...data,
      hint:
        data.provider === "duckduckgo"
          ? "Using DuckDuckGo fallback — set BRAVE_SEARCH_API_KEY or SERPER_API_KEY"
          : undefined,
    };
  },
};

export async function runBuiltinReadTool(
  name: string,
  args: Record<string, unknown>,
): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  const handler = BUILTIN_READ_HANDLERS[name];
  if (!handler) return { ok: false, error: "unknown tool" };
  try {
    const data = await handler(args);
    return { ok: true, data };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "tool failed",
    };
  }
}
