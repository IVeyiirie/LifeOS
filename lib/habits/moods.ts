import { getHabitLogsInRange } from "@/lib/db/postgres/habits";
import type { HabitLog } from "./schemas";

export interface MoodTrendPoint {
  date: string;
  mood: number;
  count: number;
}

/**
 * Get mood trend data for a specific habit over the last N days.
 * Falls back to filesystem logs when Postgres is unavailable.
 */
export async function getMoodTrend(
  habitSlug: string,
  days: number = 30,
): Promise<MoodTrendPoint[]> {
  const endDate = new Date().toISOString().split("T")[0]!;
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0]!;

  // Try Postgres first
  try {
    const logs = await getHabitLogsInRange(startDate, endDate);
    const filtered = logs.filter(
      (l) => l.habitSlug === habitSlug && l.mood !== undefined,
    );
    return aggregateMoods(filtered);
  } catch {
    // Fall back to filesystem logs
    return getMoodTrendFromFs(habitSlug, startDate, endDate);
  }
}

/**
 * Get mood trend data for ALL habits.
 */
export async function getAllMoodTrend(
  days: number = 30,
): Promise<MoodTrendPoint[]> {
  const endDate = new Date().toISOString().split("T")[0]!;
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    .toISOString()
    .split("T")[0]!;

  try {
    const logs = await getHabitLogsInRange(startDate, endDate);
    const withMood = logs.filter((l) => l.mood !== undefined);
    return aggregateMoods(withMood);
  } catch {
    return [];
  }
}

function aggregateMoods(logs: HabitLog[]): MoodTrendPoint[] {
  const map = new Map<string, { total: number; count: number }>();

  for (const log of logs) {
    if (log.mood === undefined) continue;
    const existing = map.get(log.date);
    if (existing) {
      existing.total += log.mood;
      existing.count++;
    } else {
      map.set(log.date, { total: log.mood, count: 1 });
    }
  }

  return Array.from(map.entries())
    .map(([date, { total, count }]) => ({
      date,
      mood: Math.round((total / count) * 10) / 10,
      count,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

async function getMoodTrendFromFs(
  habitSlug: string,
  startDate: string,
  endDate: string,
): Promise<MoodTrendPoint[]> {
  // Filesystem logs are stored in data/habits/logs/<date>.md
  // We need to read each date's log file and extract mood data
  // However, the current filesystem format doesn't store mood.
  // This is a best-effort fallback that returns empty.
  return [];
}
