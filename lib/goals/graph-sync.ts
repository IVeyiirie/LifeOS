/**
 * Sync goal ↔ habit links to Neo4j knowledge graph.
 */

import { getNeo4jClient } from "@/lib/db/neo4j";
import type { Goal } from "./schemas";

export async function syncGoalToGraph(goal: Goal): Promise<{ ok: boolean; error?: string }> {
  const client = getNeo4jClient();
  if (!client) return { ok: false, error: "Neo4j not configured" };

  try {
    await client.run(
      `MERGE (g:Goal { slug: $slug })
       SET g.title = $title, g.status = $status`,
      { slug: goal.slug, title: goal.title, status: goal.status },
    );

    await client.run(
      `MATCH (g:Goal { slug: $slug })
       OPTIONAL MATCH (g)-[r:SUPPORTS]->(:Habit)
       DELETE r`,
      { slug: goal.slug },
    );

    for (const habitSlug of goal.linkedHabits) {
      await client.run(
        `MERGE (h:Habit { slug: $habitSlug })
         MERGE (g:Goal { slug: $goalSlug })
         MERGE (h)-[:SUPPORTS]->(g)`,
        { habitSlug, goalSlug: goal.slug },
      );
    }

    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Graph sync failed" };
  }
}
