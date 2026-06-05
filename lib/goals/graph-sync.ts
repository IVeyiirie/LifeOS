/**
 * Sync goal ↔ habit/note links and tasks to Neo4j knowledge graph.
 */

import { getNeo4jClient } from "@/lib/db/neo4j";
import type { Goal } from "./schemas";
import type { Task } from "@/lib/tasks/schemas";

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
       OPTIONAL MATCH ()-[r:SUPPORTS]->(g)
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

    for (const noteSlug of goal.linkedNotes) {
      await client.run(
        `MERGE (n:Note { slug: $noteSlug })
         SET n.title = coalesce(n.title, $noteSlug)
         MERGE (g:Goal { slug: $goalSlug })
         MERGE (n)-[:SUPPORTS]->(g)`,
        { noteSlug, goalSlug: goal.slug },
      );
    }

    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Graph sync failed" };
  }
}

export async function syncTaskToGraph(task: Task): Promise<{ ok: boolean; error?: string }> {
  const client = getNeo4jClient();
  if (!client || !task.goalSlug) return { ok: false, error: "Neo4j not configured or no goal" };

  try {
    await client.run(
      `MERGE (t:Task { id: $id })
       SET t.title = $title, t.completed = $completed
       MERGE (g:Goal { slug: $goalSlug })
       MERGE (t)-[:SUPPORTS]->(g)`,
      {
        id: task.id,
        title: task.title,
        completed: task.completed,
        goalSlug: task.goalSlug,
      },
    );
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Graph sync failed" };
  }
}

export async function unlinkTaskFromGraph(taskId: string): Promise<void> {
  const client = getNeo4jClient();
  if (!client) return;
  try {
    await client.run(`MATCH (t:Task { id: $id }) DETACH DELETE t`, { id: taskId });
  } catch {
    // optional
  }
}
