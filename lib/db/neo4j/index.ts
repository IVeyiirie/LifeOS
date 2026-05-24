/**
 * Neo4j client stub — graph relationships (Phase 2+).
 */

export type Neo4jClient = {
  run: (cypher: string, params?: Record<string, unknown>) => Promise<unknown>;
};

export function getNeo4jClient(): Neo4jClient {
  throw new Error("Neo4j client not configured (Phase 2)");
}
