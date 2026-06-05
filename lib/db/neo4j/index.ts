import neo4j, { type Driver, type Session } from "neo4j-driver";
import { isConnectionError } from "@/lib/db/connection-utils";

export type Neo4jClient = {
  run: (
    cypher: string,
    params?: Record<string, unknown>,
  ) => Promise<{ records: unknown[] }>;
  ping: () => Promise<void>;
};

let driver: Driver | null = null;

function parseNeo4jAuth(): { user: string; password: string } | null {
  const auth = process.env.NEO4J_AUTH;
  if (auth?.includes("/")) {
    const [user, ...rest] = auth.split("/");
    const password = rest.join("/");
    if (user && password) return { user, password };
  }
  const user = process.env.NEO4J_USER;
  const password = process.env.NEO4J_PASSWORD;
  if (user && password) return { user, password };
  return null;
}

async function closeDriver(): Promise<void> {
  if (!driver) return;
  const current = driver;
  driver = null;
  await current.close().catch(() => undefined);
}

function createDriver(): Driver {
  const uri = process.env.NEO4J_URI;
  const auth = parseNeo4jAuth();
  if (!uri || !auth) {
    throw new Error("Neo4j not configured");
  }
  return neo4j.driver(uri, neo4j.auth.basic(auth.user, auth.password), {
    maxConnectionLifetime: 3_600_000, // 1 hour — recycle before server idle timeout
    connectionAcquisitionTimeout: 10_000,
  });
}

function getDriver(): Driver | null {
  const uri = process.env.NEO4J_URI;
  const auth = parseNeo4jAuth();
  if (!uri || !auth) return null;
  if (!driver) {
    driver = createDriver();
  }
  return driver;
}

async function resetDriver(): Promise<void> {
  await closeDriver();
  getDriver();
}

async function withSession<T>(
  fn: (session: Session) => Promise<T>,
): Promise<T> {
  const run = async (): Promise<T> => {
    const activeDriver = getDriver();
    if (!activeDriver) {
      throw new Error("Neo4j not configured");
    }
    const session = activeDriver.session();
    try {
      return await fn(session);
    } finally {
      await session.close();
    }
  };

  try {
    return await run();
  } catch (error) {
    if (!isConnectionError(error)) throw error;
    console.warn("[Neo4j] Connection lost — retrying with a fresh driver");
    await resetDriver();
    return run();
  }
}

export function getNeo4jClient(): Neo4jClient | null {
  if (!getDriver()) return null;

  return {
    async run(cypher, params = {}) {
      return withSession(async (session) => {
        const result = await session.run(cypher, params);
        return { records: result.records.map((r) => r.toObject()) };
      });
    },
    async ping() {
      await withSession((session) => session.run("RETURN 1 AS ok"));
    },
  };
}

export async function checkNeo4j(): Promise<{ ok: boolean; message?: string }> {
  const client = getNeo4jClient();
  if (!client) {
    return { ok: false, message: "NEO4J_URI or NEO4J_AUTH not set" };
  }
  try {
    await client.ping();
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Neo4j unreachable";
    return { ok: false, message };
  }
}
