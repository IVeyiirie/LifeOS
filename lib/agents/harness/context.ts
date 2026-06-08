import { listNoteFiles } from "@/lib/notes";
import { listGoals, computeProgress } from "@/lib/goals";
import { listHabits, getStreaks, getAllMoodTrend } from "@/lib/habits";
import { listRoutines } from "@/lib/routines/fs";
import { listTasks } from "@/lib/tasks/fs";
import { getDayOverview } from "@/lib/day-engine";
import { queryMemory } from "@/lib/agents/memory";
import type { HarnessContextSnapshot } from "./types";
import { HARNESS_AGENT_ID } from "./types";

export type HarnessContextBuildOpts = {
  noteLimit?: number;
  goalLimit?: number;
  memoryLimit?: number;
};

export async function buildHarnessContext(
  userQuery: string,
  opts?: HarnessContextBuildOpts,
): Promise<HarnessContextSnapshot> {
  const noteLimit = opts?.noteLimit ?? 8;
  const goalLimit = opts?.goalLimit ?? 6;
  const memoryLimit = opts?.memoryLimit ?? 5;

  const [notes, goals, habits, routines, tasks, moodPoints, dayEngine, memories] = await Promise.all([
    listNoteFiles(),
    listGoals(),
    listHabits(),
    listRoutines(),
    listTasks(),
    getAllMoodTrend(30).catch(() => []),
    getDayOverview(),
    queryMemory(userQuery, { agentId: HARNESS_AGENT_ID, limit: memoryLimit }).catch(
      () => [],
    ),
  ]);

  const activeGoals = goals
    .filter((g) => g.status === "active")
    .slice(0, goalLimit)
    .map((g) => ({
      slug: g.slug,
      title: g.title,
      progress: computeProgress(g),
      description: g.description?.slice(0, 200) || undefined,
      targetDate: g.targetDate,
    }));

  const streaks = await getStreaks().catch(() => ({} as Record<string, { current: number }>));
  const topStreakEntry = Object.entries(streaks).sort(
    ([, a], [, b]) => b.current - a.current,
  )[0];

  const moodValues = moodPoints.filter((p) => p.mood > 0);
  const moodAverage =
    moodValues.length > 0
      ? moodValues.reduce((s, p) => s + p.mood, 0) / moodValues.length
      : null;

  return {
    recentNotes: notes.slice(0, noteLimit).map((n) => ({
      slug: n.slug,
      title: n.title,
      updatedAt: n.updatedAt,
    })),
    activeGoals,
    routines: routines.map((r) => ({
      id: r.id,
      name: r.name,
      schedule: r.schedule,
      enabled: r.enabled,
      stepCount: r.steps.length,
    })),
    openTasks: tasks
      .filter((t) => !t.completed)
      .slice(0, 8)
      .map((t) => ({ id: t.id, title: t.title, priority: t.priority ?? "medium" })),
    habitsSummary: {
      total: habits.length,
      loggedToday: 0,
      topStreak: topStreakEntry
        ? `${topStreakEntry[0]} (${topStreakEntry[1].current}d)`
        : undefined,
    },
    moodSummary: {
      average30d: moodAverage !== null ? Math.round(moodAverage * 10) / 10 : null,
      sampleSize: moodValues.length,
    },
    dayEngine: {
      date: dayEngine.date,
      phase: dayEngine.phase,
      inboxPending: dayEngine.inboxPending,
      suggestions: dayEngine.suggestions.slice(0, 3).map((s) => ({
        title: s.title,
        body: s.body,
      })),
      modules: Object.fromEntries(
        Object.entries(dayEngine.modules).map(([k, m]) => [k, { status: m.status, detail: m.detail }]),
      ),
    },
    memories: memories.map((m) => ({
      text: m.content.slice(0, 300),
      score: undefined,
    })),
  };
}

export function formatContextForPrompt(ctx: HarnessContextSnapshot): string {
  return JSON.stringify(
    {
      recentNotes: ctx.recentNotes,
      activeGoals: ctx.activeGoals,
      routines: ctx.routines,
      openTasks: ctx.openTasks,
      habits: ctx.habitsSummary,
      mood30d: ctx.moodSummary,
      today: ctx.dayEngine,
      recalledMemories: ctx.memories,
    },
    null,
    2,
  );
}
