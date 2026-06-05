import { Pool, type QueryResultRow } from "pg";
import { isConnectionError } from "@/lib/db/connection-utils";

export {
  upsertHabit,
  upsertHabitLog,
  getHabitsFromPostgres,
  getHabitLogsFromPostgres,
  getHabitLogsInRange,
} from "./habits";
export {
  upsertFlashcard,
  getFlashcardsFromPostgres,
  deleteFlashcardFromPostgres,
  recordReview,
} from "./flashcards";

export type PostgresClient = {
  query: <T extends QueryResultRow = QueryResultRow>(
    sql: string,
    params?: unknown[],
  ) => Promise<{ rows: T[] }>;
  ping: () => Promise<void>;
};

let pool: Pool | null = null;

async function closePool(): Promise<void> {
  if (!pool) return;
  const current = pool;
  pool = null;
  await current.end().catch(() => undefined);
}

function createPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL not set");
  }

  const next = new Pool({
    connectionString: url,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
  });

  // Idle clients can error when Postgres closes them — drop the pool and reconnect on next use.
  next.on("error", (err) => {
    console.warn("[Postgres] Idle client error — pool will reconnect:", err.message);
    void closePool();
  });

  return next;
}

function getPool(): Pool | null {
  if (!process.env.DATABASE_URL) return null;
  if (!pool) {
    pool = createPool();
  }
  return pool;
}

async function resetPool(): Promise<void> {
  await closePool();
  getPool();
}

async function runQuery<T extends QueryResultRow>(
  sql: string,
  params?: unknown[],
): Promise<{ rows: T[] }> {
  const activePool = getPool();
  if (!activePool) {
    throw new Error("PostgreSQL not configured");
  }

  try {
    const result = await activePool.query<T>(sql, params);
    return { rows: result.rows };
  } catch (error) {
    if (!isConnectionError(error)) throw error;
    console.warn("[Postgres] Connection lost — retrying with a fresh pool");
    await resetPool();
    const retryPool = getPool();
    if (!retryPool) throw error;
    const result = await retryPool.query<T>(sql, params);
    return { rows: result.rows };
  }
}

export function getPostgresClient(): PostgresClient | null {
  if (!getPool()) return null;

  return {
    query: runQuery,
    ping: async () => {
      await runQuery("SELECT 1");
    },
  };
}

export async function checkPostgres(): Promise<{
  ok: boolean;
  message?: string;
}> {
  if (!process.env.DATABASE_URL) {
    return { ok: false, message: "DATABASE_URL not set" };
  }

  try {
    await runQuery("SELECT 1");
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "PostgreSQL unreachable";
    return { ok: false, message };
  }
}
