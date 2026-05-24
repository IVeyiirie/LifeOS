/**
 * PostgreSQL client stub — habits, moods, SRS, projects (Phase 2+).
 * Use DATABASE_URL from environment; never expose credentials to the client.
 */

export type PostgresClient = {
  query: <T = unknown>(
    sql: string,
    params?: unknown[],
  ) => Promise<{ rows: T[] }>;
};

export function getPostgresClient(): PostgresClient {
  throw new Error("PostgreSQL client not configured (Phase 2)");
}
