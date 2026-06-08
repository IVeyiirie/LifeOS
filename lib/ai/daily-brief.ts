/**
 * Proactive Daily Brief — morning-style digest combining day engine,
 * tasks, calendar, stats, Hindsight memory, and optional web topics.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chatComplete } from "@/lib/ai/deepseek";
import { DAILY_BRIEF_PROMPT } from "@/lib/ai/prompts";
import { getDigestStats, type DigestData } from "@/lib/ai/digest";
import { searchWeb } from "@/lib/agents/harness/web-search";
import { createHindsightClient } from "@/lib/ai/hindsight";
import { getDayOverview } from "@/lib/day-engine";
import { listGoals, computeProgress } from "@/lib/goals";
import { listTasks } from "@/lib/tasks/fs";
import { getCalendarEvents } from "@/lib/calendar";
import { todayLocalDateKey } from "@/lib/dates/local";
import { readSettings } from "@/lib/settings/store";

export type BriefPriority = {
  title: string;
  reason: string;
  href?: string;
};

export type BriefScheduleItem = {
  title: string;
  type: string;
  subtitle?: string;
  href?: string;
};

export type DailyBriefData = {
  date: string;
  phase: "morning" | "day" | "evening";
  summary: string | null;
  priorities: BriefPriority[];
  schedule: BriefScheduleItem[];
  memoryInsight: string | null;
  webHighlights: { title: string; url: string; snippet: string }[];
  stats: DigestData["stats"];
  dayEngine: {
    inboxPending: number;
    suggestions: { title: string; body: string; href: string }[];
  };
  generatedAt: string;
  disabled?: boolean;
};

const BRIEF_DIR = path.join(process.cwd(), "data", "daily-briefs");
const memoryCache = new Map<string, { data: DailyBriefData; cachedAt: number }>();
const CACHE_TTL_MS = 60 * 60 * 1000;

function briefFilePath(date: string): string {
  return path.join(BRIEF_DIR, `${date}.json`);
}

function cacheKey(date: string): string {
  return `brief:${date}`;
}

async function readPersistedBrief(date: string): Promise<DailyBriefData | null> {
  try {
    const raw = await readFile(briefFilePath(date), "utf8");
    return JSON.parse(raw) as DailyBriefData;
  } catch {
    return null;
  }
}

async function persistBrief(data: DailyBriefData): Promise<void> {
  await mkdir(BRIEF_DIR, { recursive: true });
  await writeFile(briefFilePath(data.date), JSON.stringify(data, null, 2), "utf8");
}

function getCachedBrief(date: string): DailyBriefData | null {
  const entry = memoryCache.get(cacheKey(date));
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    memoryCache.delete(cacheKey(date));
    return null;
  }
  return entry.data;
}

function setCachedBrief(data: DailyBriefData): void {
  memoryCache.set(cacheKey(data.date), { data, cachedAt: Date.now() });
}

function greetingForPhase(phase: DailyBriefData["phase"], name: string): string {
  const who = name && name !== "You" ? name : "there";
  if (phase === "morning") return `Good morning, ${who}.`;
  if (phase === "evening") return `Good evening, ${who}.`;
  return `Hello, ${who}.`;
}

async function buildPriorities(
  dayOverview: Awaited<ReturnType<typeof getDayOverview>>,
): Promise<BriefPriority[]> {
  const priorities: BriefPriority[] = [];

  for (const s of dayOverview.suggestions.slice(0, 2)) {
    priorities.push({
      title: s.title,
      reason: s.body,
      href: s.href,
    });
  }

  const tasks = (await listTasks())
    .filter((t) => !t.completed)
    .sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      return (order[a.priority ?? "medium"] ?? 1) - (order[b.priority ?? "medium"] ?? 1);
    });

  for (const task of tasks.slice(0, 3)) {
    if (priorities.length >= 5) break;
    if (priorities.some((p) => p.title === task.title)) continue;
    priorities.push({
      title: task.title,
      reason: `${task.priority ?? "medium"} priority task`,
      href: "/dashboard/tasks",
    });
  }

  if (dayOverview.inboxPending > 0) {
    priorities.push({
      title: "Process inbox",
      reason: `${dayOverview.inboxPending} capture${dayOverview.inboxPending === 1 ? "" : "s"} waiting`,
      href: "/dashboard/inbox",
    });
  }

  const goals = (await listGoals())
    .filter((g) => g.status === "active")
    .sort((a, b) => computeProgress(b) - computeProgress(a));

  if (goals[0] && priorities.length < 6) {
    const g = goals[0];
    priorities.push({
      title: g.title,
      reason: `Active goal · ${computeProgress(g)}% progress`,
      href: `/dashboard/goals`,
    });
  }

  return priorities.slice(0, 6);
}

async function buildSchedule(date: string): Promise<BriefScheduleItem[]> {
  const events = await getCalendarEvents(date, date);
  return events.slice(0, 8).map((e) => ({
    title: e.title,
    type: e.entityType,
    subtitle: e.subtitle,
    href: e.href,
  }));
}

async function fetchMemoryInsight(): Promise<string | null> {
  const client = createHindsightClient();
  if (!client) return null;

  const { memories } = await client.recall(
    "What patterns, goals, or insights should guide today?",
    { limit: 5, budget: "low" },
  );

  if (memories.length === 0) return null;

  const reflect = await client.reflect(
    "Based on recent Life OS activity, what is the single most useful insight for today?",
    {
      budget: "low",
      context: memories.map((m) => m.text).join("\n").slice(0, 3000),
    },
  );

  return reflect?.text?.trim() ?? memories[0]?.text?.slice(0, 280) ?? null;
}

async function fetchWebHighlights(
  topicsRaw: string,
): Promise<{ title: string; url: string; snippet: string }[]> {
  const topics = topicsRaw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 2);

  if (topics.length === 0) return [];

  const highlights: { title: string; url: string; snippet: string }[] = [];

  for (const topic of topics) {
    try {
      const result = await searchWeb(topic, 2);
      highlights.push(...result.results.slice(0, 2));
    } catch {
      continue;
    }
  }

  return highlights.slice(0, 4);
}

function formatContextForPrompt(data: {
  phase: DailyBriefData["phase"];
  stats: DigestData["stats"];
  dayOverview: Awaited<ReturnType<typeof getDayOverview>>;
  priorities: BriefPriority[];
  schedule: BriefScheduleItem[];
  memoryInsight: string | null;
  webHighlights: DailyBriefData["webHighlights"];
  displayName: string;
}): string {
  const lines: string[] = [
    `Phase: ${data.phase}`,
    `User: ${data.displayName}`,
    "",
    "--- Day engine ---",
    `Inbox pending: ${data.dayOverview.inboxPending}`,
    ...data.dayOverview.suggestions.map((s) => `- ${s.title}: ${s.body}`),
    "",
    "--- Priorities ---",
    ...data.priorities.map((p) => `- ${p.title}: ${p.reason}`),
    "",
    "--- Today's schedule ---",
    ...(data.schedule.length > 0
      ? data.schedule.map((s) => `- [${s.type}] ${s.title}${s.subtitle ? ` — ${s.subtitle}` : ""}`)
      : ["(nothing scheduled)"]),
    "",
    "--- Stats ---",
    `Habits: ${data.stats.habitsCompleted}/${data.stats.habitsTotal}`,
    `Mood avg: ${data.stats.moodAverage ?? "n/a"}`,
    `Flashcards due: ${data.stats.flashcardsDue}`,
    `Notes updated: ${data.stats.notesUpdated}`,
  ];

  if (data.memoryInsight) {
    lines.push("", "--- Memory insight ---", data.memoryInsight);
  }

  if (data.webHighlights.length > 0) {
    lines.push(
      "",
      "--- Web highlights ---",
      ...data.webHighlights.map((w) => `- ${w.title}: ${w.snippet}`),
    );
  }

  return lines.join("\n");
}

export async function generateDailyBrief(opts?: {
  refresh?: boolean;
}): Promise<DailyBriefData> {
  const settings = readSettings();
  const date = todayLocalDateKey();

  if (!settings.digestEnabled) {
    return {
      date,
      phase: "day",
      summary: null,
      priorities: [],
      schedule: [],
      memoryInsight: null,
      webHighlights: [],
      stats: await getDigestStats("daily"),
      dayEngine: { inboxPending: 0, suggestions: [] },
      generatedAt: new Date().toISOString(),
      disabled: true,
    };
  }

  if (!opts?.refresh) {
    const cached = getCachedBrief(date) ?? (await readPersistedBrief(date));
    if (cached && !cached.disabled) return cached;
  }

  const dayOverview = await getDayOverview();

  const [stats, priorities, schedule, memoryInsight, webHighlights] =
    await Promise.all([
      getDigestStats("daily"),
      buildPriorities(dayOverview),
      buildSchedule(date),
      fetchMemoryInsight(),
      fetchWebHighlights(settings.briefWebTopics ?? ""),
    ]);

  const context = formatContextForPrompt({
    phase: dayOverview.phase,
    stats,
    dayOverview,
    priorities,
    schedule,
    memoryInsight,
    webHighlights,
    displayName: settings.displayName,
  });

  let summary: string | null = null;
  try {
    const response = await chatComplete([
      {
        role: "system",
        content:
          "You are Life OS, a warm personal growth assistant. Write concise, actionable daily briefs.",
      },
      {
        role: "user",
        content: DAILY_BRIEF_PROMPT(context, greetingForPhase(dayOverview.phase, settings.displayName)),
      },
    ]);
    summary = response?.trim() ?? null;
  } catch (error) {
    console.error("Daily brief generation failed:", error);
  }

  const data: DailyBriefData = {
    date,
    phase: dayOverview.phase,
    summary,
    priorities,
    schedule,
    memoryInsight,
    webHighlights,
    stats,
    dayEngine: {
      inboxPending: dayOverview.inboxPending,
      suggestions: dayOverview.suggestions,
    },
    generatedAt: new Date().toISOString(),
  };

  setCachedBrief(data);
  await persistBrief(data).catch(() => undefined);
  return data;
}
