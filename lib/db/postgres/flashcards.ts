import { getPostgresClient } from "./index";
import type { Flashcard } from "@/lib/flashcards/schemas";

function mapRowToFlashcard(row: {
  id: string;
  deck: string;
  front: string;
  back: string;
  tags: string[];
  created_at: Date;
  updated_at: Date;
  due: string;
  interval: number;
  ease: number;
  reps: number;
}): Flashcard {
  return {
    id: row.id,
    deck: row.deck,
    front: row.front,
    back: row.back,
    tags: row.tags ?? [],
    created: row.created_at.toISOString(),
    updated: row.updated_at.toISOString(),
    due: row.due,
    interval: row.interval,
    ease: row.ease,
    reps: row.reps,
  };
}

/**
 * Upsert a flashcard into Postgres.
 */
export async function upsertFlashcard(
  card: Flashcard,
): Promise<{ ok: boolean; error?: string }> {
  const pg = getPostgresClient();
  if (!pg) return { ok: false, error: "Postgres unavailable" };

  try {
    await pg.query(
      `INSERT INTO flashcards (id, deck, front, back, tags, created_at, updated_at, due, interval, ease, reps)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (id) DO UPDATE SET
         deck = EXCLUDED.deck,
         front = EXCLUDED.front,
         back = EXCLUDED.back,
         tags = EXCLUDED.tags,
         updated_at = EXCLUDED.updated_at,
         due = EXCLUDED.due,
         interval = EXCLUDED.interval,
         ease = EXCLUDED.ease,
         reps = EXCLUDED.reps`,
      [
        card.id,
        card.deck,
        card.front,
        card.back,
        card.tags,
        card.created,
        card.updated,
        card.due,
        card.interval,
        card.ease,
        card.reps,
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
 * Get flashcards from Postgres, optionally filtered by deck.
 */
export async function getFlashcardsFromPostgres(
  deck?: string,
): Promise<Flashcard[]> {
  const pg = getPostgresClient();
  if (!pg) return [];

  let sql = "SELECT * FROM flashcards";
  const params: unknown[] = [];

  if (deck) {
    sql += " WHERE deck = $1";
    params.push(deck);
  }
  sql += " ORDER BY updated_at DESC";

  const { rows } = await pg.query<{
    id: string;
    deck: string;
    front: string;
    back: string;
    tags: string[];
    created_at: Date;
    updated_at: Date;
    due: string;
    interval: number;
    ease: number;
    reps: number;
  }>(sql, params);

  return rows.map(mapRowToFlashcard);
}

/**
 * Delete a flashcard from Postgres.
 */
export async function deleteFlashcardFromPostgres(
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  const pg = getPostgresClient();
  if (!pg) return { ok: false, error: "Postgres unavailable" };

  try {
    await pg.query("DELETE FROM flashcards WHERE id = $1", [id]);
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown Postgres error";
    return { ok: false, error: message };
  }
}

/**
 * Record a flashcard review in Postgres.
 */
export async function recordReview(review: {
  cardId: string;
  quality: number;
}): Promise<{ ok: boolean; error?: string }> {
  const pg = getPostgresClient();
  if (!pg) return { ok: false, error: "Postgres unavailable" };

  try {
    await pg.query(
      "INSERT INTO flashcard_reviews (card_id, quality) VALUES ($1, $2)",
      [review.cardId, review.quality],
    );
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown Postgres error";
    return { ok: false, error: message };
  }
}
