/**
 * AI Digest Module
 *
 * Generates AI-powered daily and weekly digests by aggregating
 * user data (habits, flashcards, mood, notes) and summarizing
 * via Deepseek chat.
 *
 * Non-streaming one-shot generation (like generateQuiz pattern).
 * Cached per period to avoid redundant API calls.
 */

import { chatComplete } from "@/lib/ai/deepseek";
import { DIGEST_PROMPT } from "@/lib/ai/prompts";
import { getLog, listHabits, getStreaks } from "@/lib/habits";
import { getAllMoodTrend } from "@/lib/habits/moods";
import { getDueCards, listCards, listDecks } from "@/lib/flashcards";
import { listNoteFiles } from "@/lib/notes/fs";

export type DigestPeriod = "daily" | "weekly";
export type DigestData = {
  period: DigestPeriod;
  date: string; // ISO date string
  summary: string | null; // AI-generated markdown
  stats: {
    habitsCompleted: number;
    habitsTotal: number;
    streaks: Record<string, { current: number; longest: number; total: number }>;
    moodAverage: number | null;
    flashcardsDue: number;
    flashcardsReviewed: number;
    flashcardsTotal: number;
    decks: number;
    notesCreated: number;
    notesUpdated: number;
  };
  generatedAt: string;
};

// In-memory cache to avoid regenerating within the same period
const digestCache = new Map<string, { data: DigestData; cachedAt: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function cacheKey(period: DigestPeriod): string {
  const today = new Date().toISOString().split("T")[0]!;
  if (period === "weekly") {
    // Monday of current week
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff)).toISOString().split("T")[0]!;
    return `weekly:${monday}`;
  }
  return `daily:${today}`;
}

function getCachedDigest(period: DigestPeriod): DigestData | null {
  const key = cacheKey(period);
  const entry = digestCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    digestCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCachedDigest(period: DigestPeriod, data: DigestData): void {
  const key = cacheKey(period);
  digestCache.set(key, { data, cachedAt: Date.now() });
}

/**
 * Build the stats portion of the digest (no AI call).
 */
export async function getDigestStats(period: DigestPeriod): Promise<DigestData["stats"]> {
  const today = new Date().toISOString().split("T")[0]!;
  const days = period === "weekly" ? 7 : 1;

  // Generate date list for the period
  const dates: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split("T")[0]!);
  }

  // Habits
  const habits = await listHabits();
  const habitsTotal = habits.length;
  let habitsCompleted = 0;
  for (const date of dates) {
    const logs = await getLog(date);
    habitsCompleted += logs.filter(l => l.completed).length;
  }
  const streaks = await getStreaks();

  // Mood
  let moodAverage: number | null = null;
  try {
    const moodTrend = await getAllMoodTrend(days);
    if (moodTrend.length > 0) {
      const total = moodTrend.reduce((sum, p) => sum + p.mood, 0);
      moodAverage = Math.round((total / moodTrend.length) * 10) / 10;
    }
  } catch {
    // Mood data unavailable
  }

  // Flashcards
  const allCards = await listCards();
  const flashcardsTotal = allCards.length;
  const dueCards = await getDueCards();
  const flashcardsDue = dueCards.length;
  // Reviewed count — approximate from SM-2 reps tracking (cards with reps > 0 that are not due)
  const flashcardsReviewed = allCards.filter(c => c.reps > 0 && c.due > today).length;
  const decks = (await listDecks()).length;

  // Notes
  const noteFiles = await listNoteFiles();
  const notesCreated = noteFiles.length;
  // Notes updated in period
  const periodStart = new Date(dates[dates.length - 1]!).getTime();
  const notesUpdated = noteFiles.filter(n => new Date(n.updatedAt).getTime() >= periodStart).length;

  return {
    habitsCompleted,
    habitsTotal,
    streaks,
    moodAverage,
    flashcardsDue,
    flashcardsReviewed,
    flashcardsTotal,
    decks,
    notesCreated,
    notesUpdated,
  };
}

/**
 * Format stats into a human-readable string for the AI prompt.
 */
function formatStatsForPrompt(stats: DigestData["stats"]): string {
  const lines: string[] = [];

  lines.push(`Period: ${stats.notesUpdated > 5 ? "Weekly" : "Daily"} Digest`);
  lines.push("");
  lines.push("--- Habits ---");
  lines.push(`Completed: ${stats.habitsCompleted} / ${stats.habitsTotal}`);
  if (stats.moodAverage !== null) {
    lines.push(`Average mood: ${stats.moodAverage}/10`);
  }
  const activeStreaks = Object.entries(stats.streaks)
    .filter(([, s]) => s.current > 1)
    .map(([slug, s]) => `${slug}: ${s.current} day streak (longest: ${s.longest})`);
  if (activeStreaks.length > 0) {
    lines.push(`Active streaks: ${activeStreaks.join("; ")}`);
  }
  lines.push("");
  lines.push("--- Flashcards ---");
  lines.push(`Total cards: ${stats.flashcardsTotal}`);
  lines.push(`Due for review: ${stats.flashcardsDue}`);
  lines.push(`Reviewed recently: ${stats.flashcardsReviewed}`);
  lines.push(`Decks: ${stats.decks}`);
  lines.push("");
  lines.push("--- Notes ---");
  lines.push(`Total notes: ${stats.notesCreated}`);
  lines.push(`Updated in period: ${stats.notesUpdated}`);

  return lines.join("\n");
}

/**
 * Generate a full digest (stats + AI summary).
 * Returns cached result if available within TTL.
 */
export async function generateDigest(period: DigestPeriod): Promise<DigestData> {
  // Check cache first
  const cached = getCachedDigest(period);
  if (cached) return cached;

  const today = new Date().toISOString();
  const stats = await getDigestStats(period);
  const formatted = formatStatsForPrompt(stats);

  // Generate AI summary
  let summary: string | null = null;
  try {
    const prompt = DIGEST_PROMPT(formatted, period);
    const response = await chatComplete([
      { role: "system", content: "You are a concise, warm personal growth assistant. Generate a brief narrative digest." },
      { role: "user", content: prompt },
    ]);
    summary = response?.trim() ?? null;
  } catch (error) {
    console.error("Digest generation failed:", error);
  }

  const data: DigestData = {
    period,
    date: today,
    summary,
    stats,
    generatedAt: today,
  };

  setCachedDigest(period, data);
  return data;
}
