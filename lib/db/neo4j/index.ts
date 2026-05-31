import neo4j, { type Driver, type Session } from "neo4j-driver";

export type Neo4jClient = {
  run: (
    cypher: string,
    params?: Record<string, unknown>,
  ) => Promise<{ records: unknown[] }>;
  ping: () => Promise<void>;
};

let driver: Driver | null = null;
let driverDisabled = false;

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

function getDriver(): Driver | null {
  if (driverDisabled) return null;
  const uri = process.env.NEO4J_URI;
  const auth = parseNeo4jAuth();
  if (!uri || !auth) return null;
  if (!driver) {
    driver = neo4j.driver(uri, neo4j.auth.basic(auth.user, auth.password));
  }
  return driver;
}

async function withSession<T>(
  fn: (session: Session) => Promise<T>,
): Promise<T> {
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
    driverDisabled = true;
    if (driver) {
      await driver.close().catch(() => undefined);
      driver = null;
    }
    return { ok: false, message };
  }
}
