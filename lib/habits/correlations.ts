/**
 * Habit - Mood Correlations Module
 *
 * Analyzes how each habit correlates with mood over time.
 * Provides both statistical data and AI-generated insights.
 */

import { getHabitLogsInRange } from "@/lib/db/postgres/habits";
import { listHabits } from "@/lib/habits";
import { chatComplete } from "@/lib/ai/deepseek";
import type { Habit, HabitLog } from "@/lib/habits/schemas";

export interface HabitMoodCorrelation {
  habit: Pick<Habit, "slug" | "title" | "icon" | "color">;
  /** Average mood on days this habit was logged */
  moodWithHabit: number | null;
  /** Average mood on days without this habit */
  moodWithoutHabit: number | null;
  /** Difference: moodWithHabit - moodWithoutHabit */
  moodDelta: number | null;
  /** Number of days with data for this habit */
  sampleSize: number;
  /** Correlation strength: "strong" | "moderate" | "weak" | "insufficient" */
  correlationStrength: "strong" | "moderate" | "weak" | "insufficient";
  /** AI-generated insight about this correlation */
  insight: string | null;
}

export interface MoodCorrelationReport {
  period: string; // e.g., "last_30_days"
  correlations: HabitMoodCorrelation[];
  overallAverageMood: number;
  /** AI-generated summary of overall patterns */
  summary: string | null;
  generatedAt: string;
}

/**
 * Calculate the average mood from a set of habit logs.
 */
function averageMood(logs: HabitLog[]): number | null {
  const withMood = logs.filter((l) => l.mood !== undefined && l.mood !== null);
  if (withMood.length === 0) return null;
  const sum = withMood.reduce((s, l) => s + (l.mood ?? 0), 0);
  return Math.round((sum / withMood.length) * 10) / 10;
}

/**
 * Determine correlation strength based on effect size and sample size.
 */
function determineStrength(
  delta: number | null,
  sampleSize: number,
): "strong" | "moderate" | "weak" | "insufficient" {
  if (delta === null || sampleSize < 3) return "insufficient";
  if (sampleSize < 7) return "weak";
  if (Math.abs(delta) >= 1.5 && sampleSize >= 10) return "strong";
  if (Math.abs(delta) >= 0.5) return "moderate";
  return "weak";
}

/**
 * Get mood correlation data for all habits over the last N days.
 */
export async function getMoodCorrelations(
  days: number = 30,
): Promise<MoodCorrelationReport> {
  const endDate = new Date().toISOString().split("T")[0]!;
  const startDate = new Date(
    Date.now() - days * 24 * 60 * 60 * 1000,
  )
    .toISOString()
    .split("T")[0]!;

  // Get all logs with mood data
  let logs: HabitLog[] = [];
  try {
    logs = await getHabitLogsInRange(startDate, endDate);
  } catch {
    // Postgres unavailable -- return empty
    return {
      period: `last_${days}_days`,
      correlations: [],
      overallAverageMood: 0,
      summary: null,
      generatedAt: new Date().toISOString(),
    };
  }

  const habits = await listHabits();
  const overallAverageMood = averageMood(logs) ?? 0;

  // Group logs by habit slug
  const logsByHabit = new Map<string, HabitLog[]>();
  for (const log of logs) {
    const existing = logsByHabit.get(log.habitSlug) ?? [];
    existing.push(log);
    logsByHabit.set(log.habitSlug, existing);
  }

  // Group logs by date for "without habit" calculation
  const logsByDate = new Map<string, HabitLog[]>();
  for (const log of logs) {
    const existing = logsByDate.get(log.date) ?? [];
    existing.push(log);
    logsByDate.set(log.date, existing);
  }

  const correlations: HabitMoodCorrelation[] = [];

  for (const habit of habits) {
    const habitLogs = logsByHabit.get(habit.slug) ?? [];
    const sampleSize = habitLogs.length;

    // Mood on days with this habit
    const moodWith = averageMood(habitLogs);

    // Mood on days without this habit
    const daysWithHabit = new Set(habitLogs.map((l) => l.date));
    const withoutHabit: HabitLog[] = [];
    for (const [date, dayLogs] of logsByDate) {
      if (!daysWithHabit.has(date)) {
        withoutHabit.push(...dayLogs);
      }
    }
    const moodWithout = averageMood(withoutHabit);

    // Delta
    const moodDelta =
      moodWith !== null && moodWithout !== null
        ? Math.round((moodWith - moodWithout) * 10) / 10
        : null;

    const correlationStrength = determineStrength(moodDelta, sampleSize);

    correlations.push({
      habit: {
        slug: habit.slug,
        title: habit.title,
        icon: habit.icon,
        color: habit.color,
      },
      moodWithHabit: moodWith,
      moodWithoutHabit: moodWithout,
      moodDelta,
      sampleSize,
      correlationStrength,
      insight: null, // filled below
    });
  }

  // Sort by absolute delta (most impactful first)
  correlations.sort(
    (a, b) => Math.abs(b.moodDelta ?? 0) - Math.abs(a.moodDelta ?? 0),
  );

  // Generate simple insights for each meaningful correlation
  const meaningful = correlations.filter(
    (c) => c.correlationStrength !== "insufficient" && c.sampleSize >= 5,
  );

  for (const corr of meaningful) {
    corr.insight = generateSimpleInsight(corr);
  }

  // Generate overall AI summary
  let summary: string | null = null;
  const topCorrelations = meaningful.slice(0, 3);
  if (topCorrelations.length > 0) {
    try {
      const dataForAI = topCorrelations
        .map(
          (c) =>
            `${c.habit.title}: mood ${c.moodWithHabit}/10 with habit, ${c.moodWithoutHabit}/10 without (delta: ${c.moodDelta}, strength: ${c.correlationStrength})`,
        )
        .join("\n");

      const prompt = `Analyze these habit-mood correlations from a user's personal tracking data. Write 2-3 sentences of warm, actionable insight.

${dataForAI}

Consider: What habits seem to help most? What's the user doing right?`;

      const response = await chatComplete([
        {
          role: "system",
          content: "You are a warm, insightful personal analytics coach.",
        },
        { role: "user", content: prompt },
      ]);
      summary = response?.trim() ?? null;
    } catch {
      summary = null;
    }
  }

  return {
    period: `last_${days}_days`,
    correlations,
    overallAverageMood,
    summary,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Generate a simple insight string without AI call (for per-habit display).
 */
function generateSimpleInsight(corr: HabitMoodCorrelation): string {
  if (corr.moodDelta === null) return "Not enough data to analyze.";

  const absDelta = Math.abs(corr.moodDelta);
  const direction = corr.moodDelta > 0 ? "higher" : "lower";
  const word =
    absDelta >= 1.5
      ? "significantly"
      : absDelta >= 0.5
        ? "moderately"
        : "slightly";

  if (corr.moodDelta > 0) {
    return `Mood is ${word} ${direction} (${corr.moodDelta.toFixed(1)} pts) on days you logged this habit.`;
  } else {
    return `Mood is ${word} ${direction} (${Math.abs(corr.moodDelta).toFixed(1)} pts) on days you logged this habit.`;
  }
}
