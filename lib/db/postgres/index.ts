import { Pool, type QueryResultRow } from "pg";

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
let poolDisabled = false;

function getPool(): Pool | null {
  if (poolDisabled) return null;
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!pool) {
    pool = new Pool({ connectionString: url, max: 5 });
    pool.on("error", () => {
      poolDisabled = true;
    });
  }
  return pool;
}

export function getPostgresClient(): PostgresClient | null {
  const activePool = getPool();
  if (!activePool) return null;

  return {
    async query<T extends QueryResultRow = QueryResultRow>(
      sql: string,
      params?: unknown[],
    ) {
      const result = await activePool.query<T>(sql, params);
      return { rows: result.rows };
    },
    async ping() {
      await activePool.query("SELECT 1");
    },
  };
}

export async function checkPostgres(): Promise<{
  ok: boolean;
  message?: string;
}> {
  const client = getPostgresClient();
  if (!client) {
    return { ok: false, message: "DATABASE_URL not set" };
  }
  try {
    await client.ping();
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "PostgreSQL unreachable";
    poolDisabled = true;
    return { ok: false, message };
  }
}
