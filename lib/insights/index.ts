import { computeProgress } from "@/lib/goals/progress";
import { listGoals } from "@/lib/goals";
import { listHabits, getStreaks, getLog } from "@/lib/habits/fs";
import { listNoteFiles } from "@/lib/notes/fs";
import { listTasks } from "@/lib/tasks/fs";
import { getAllMoodTrend } from "@/lib/habits/moods";
import { getDueCards } from "@/lib/flashcards/fs";

export interface InsightsData {
  habits: {
    total: number;
    loggedToday: number;
    avgStreak: number;
    topStreak: { title: string; current: number } | null;
  };
  notes: {
    total: number;
    thisWeek: number;
  };
  goals: {
    active: number;
    avgProgress: number;
  };
  tasks: {
    pending: number;
    completed: number;
    completionRate: number;
  };
  mood: {
    trend: { date: string; mood: number }[];
    average: number;
  };
  flashcards: {
    due: number;
  };
  weeklyActivity: { date: string; habits: number; notes: number }[];
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().split("T")[0]!;
}

export async function getInsights(): Promise<InsightsData> {
  const today = new Date().toISOString().split("T")[0]!;
  const weekAgo = daysAgo(7);

  const [habits, streaks, todayLogs, notes, goals, tasks, moodTrend, dueCards] =
    await Promise.all([
      listHabits(),
      getStreaks(),
      getLog(today),
      listNoteFiles(),
      listGoals(),
      listTasks(),
      getAllMoodTrend(14).catch(() => []),
      getDueCards().catch(() => []),
    ]);

  const activeGoals = goals.filter((g) => g.status === "active");
  const avgProgress =
    activeGoals.length > 0
      ? Math.round(
          activeGoals.reduce((s, g) => s + computeProgress(g), 0) / activeGoals.length,
        )
      : 0;

  let topStreak: InsightsData["habits"]["topStreak"] = null;
  let streakSum = 0;
  for (const h of habits) {
    const s = streaks[h.slug]?.current ?? 0;
    streakSum += s;
    if (!topStreak || s > topStreak.current) {
      topStreak = { title: h.title, current: s };
    }
  }

  const notesThisWeek = notes.filter((n) => n.updatedAt >= weekAgo).length;
  const pending = tasks.filter((t) => !t.completed).length;
  const completed = tasks.filter((t) => t.completed).length;
  const completionRate =
    tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;

  const moodPoints = moodTrend.map((m) => ({ date: m.date, mood: m.mood }));
  const moodAvg =
    moodPoints.length > 0
      ? Math.round((moodPoints.reduce((s, p) => s + p.mood, 0) / moodPoints.length) * 10) / 10
      : 0;

  const weeklyActivity: InsightsData["weeklyActivity"] = [];
  for (let i = 6; i >= 0; i--) {
    const date = daysAgo(i);
    const logs = await getLog(date);
    weeklyActivity.push({
      date,
      habits: logs.filter((l) => l.completed).length,
      notes: notes.filter((n) => n.updatedAt.startsWith(date)).length,
    });
  }

  return {
    habits: {
      total: habits.length,
      loggedToday: todayLogs.filter((l) => l.completed).length,
      avgStreak: habits.length > 0 ? Math.round(streakSum / habits.length) : 0,
      topStreak,
    },
    notes: { total: notes.length, thisWeek: notesThisWeek },
    goals: { active: activeGoals.length, avgProgress },
    tasks: { pending, completed, completionRate },
    mood: { trend: moodPoints, average: moodAvg },
    flashcards: { due: dueCards.length },
    weeklyActivity,
  };
}
