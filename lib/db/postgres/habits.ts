import { getPostgresClient } from "./index";
import type { Habit, HabitLog } from "@/lib/habits/schemas";

/**
 * Upsert a habit into Postgres.
 * Safe to call even when Postgres is unavailable — returns { ok, error }.
 */
export async function upsertHabit(
  habit: Habit,
): Promise<{ ok: boolean; error?: string }> {
  const pg = getPostgresClient();
  if (!pg) return { ok: false, error: "Postgres unavailable" };

  try {
    await pg.query(
      `INSERT INTO habits (slug, title, description, frequency, target, icon, color, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (slug) DO UPDATE SET
         title = EXCLUDED.title,
         description = EXCLUDED.description,
         frequency = EXCLUDED.frequency,
         target = EXCLUDED.target,
         icon = EXCLUDED.icon,
         color = EXCLUDED.color,
         updated_at = EXCLUDED.updated_at`,
      [
        habit.slug,
        habit.title,
        habit.description ?? "",
        habit.frequency ?? "daily",
        habit.target ?? 1,
        habit.icon ?? "📝",
        habit.color ?? "#8B5CF6",
        habit.created ?? new Date().toISOString(),
        habit.updated ?? new Date().toISOString(),
      ],
    );
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown Postgres error";
    return { ok: false, error: message };
  }
}

/**
 * Upsert a habit log entry into Postgres.
 */
export async function upsertHabitLog(
  log: HabitLog,
): Promise<{ ok: boolean; error?: string }> {
  const pg = getPostgresClient();
  if (!pg) return { ok: false, error: "Postgres unavailable" };

  try {
    await pg.query(
      `INSERT INTO habit_logs (habit_slug, log_date, completed, count, note, mood)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (habit_slug, log_date) DO UPDATE SET
         completed = EXCLUDED.completed,
         count = EXCLUDED.count,
         note = EXCLUDED.note,
         mood = EXCLUDED.mood`,
      [
        log.habitSlug,
        log.date,
        log.completed,
        log.count,
        log.note ?? "",
        log.mood ?? null,
      ],
    );
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown Postgres error";
    return { ok: false, error: message };
  }
}

/**
 * Get all habits from Postgres.
 */
export async function getHabitsFromPostgres(): Promise<Habit[]> {
  const pg = getPostgresClient();
  if (!pg) return [];

  const { rows } = await pg.query<{
    slug: string;
    title: string;
    description: string;
    frequency: string;
    target: number;
    icon: string;
    color: string;
    created_at: Date;
    updated_at: Date;
  }>("SELECT * FROM habits ORDER BY created_at ASC");

  return rows.map((r) => ({
    title: r.title,
    slug: r.slug,
    description: r.description,
    frequency: r.frequency as Habit["frequency"],
    target: r.target,
    icon: r.icon,
    color: r.color,
    created: r.created_at.toISOString(),
    updated: r.updated_at.toISOString(),
  }));
}

/**
 * Get habit logs for a specific habit from Postgres.
 */
export async function getHabitLogsFromPostgres(
  slug: string,
): Promise<HabitLog[]> {
  const pg = getPostgresClient();
  if (!pg) return [];

  const { rows } = await pg.query<{
    habit_slug: string;
    log_date: string;
    completed: boolean;
    count: number;
    note: string;
    mood: number | null;
  }>(
    "SELECT habit_slug, log_date, completed, count, note, mood FROM habit_logs WHERE habit_slug = $1 ORDER BY log_date DESC",
    [slug],
  );

  return rows.map((r) => ({
    date: r.log_date,
    habitSlug: r.habit_slug,
    completed: r.completed,
    count: r.count,
    note: r.note,
    mood: r.mood ?? undefined,
  }));
}

/**
 * Get all habit logs within a date range from Postgres.
 */
export async function getHabitLogsInRange(
  startDate: string,
  endDate: string,
): Promise<HabitLog[]> {
  const pg = getPostgresClient();
  if (!pg) return [];

  const { rows } = await pg.query<{
    habit_slug: string;
    log_date: string;
    completed: boolean;
    count: number;
    note: string;
    mood: number | null;
  }>(
    "SELECT habit_slug, log_date, completed, count, note, mood FROM habit_logs WHERE log_date >= $1 AND log_date <= $2 ORDER BY log_date ASC",
    [startDate, endDate],
  );

  return rows.map((r) => ({
    date: r.log_date,
    habitSlug: r.habit_slug,
    completed: r.completed,
    count: r.count,
    note: r.note,
    mood: r.mood ?? undefined,
  }));
}

export async function deleteHabitFromPostgres(
  slug: string,
): Promise<{ ok: boolean; error?: string }> {
  const pg = getPostgresClient();
  if (!pg) return { ok: false, error: "Postgres unavailable" };

  try {
    await pg.query("DELETE FROM habits WHERE slug = $1", [slug]);
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown Postgres error";
    return { ok: false, error: message };
  }
}
