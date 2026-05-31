import { apiFetch } from "../client";
import type { Habit, MoodTrendPoint } from "@lifeos/shared";

export async function listHabits(): Promise<{ habits: Habit[] }> {
  return apiFetch("/api/habits");
}

export async function logHabit(
  slug: string,
  mood?: number,
): Promise<void> {
  await apiFetch(`/api/habits/${slug}`, {
    method: "POST",
    body: JSON.stringify({ done: true, mood }),
  });
}

export async function getMoodTrend(): Promise<{ trends: MoodTrendPoint[] }> {
  return apiFetch("/api/habits/moods");
}
