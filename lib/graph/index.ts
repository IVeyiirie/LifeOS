import { getNeo4jClient } from "@/lib/db/neo4j";
import { listNoteFiles, readNoteFile } from "@/lib/notes/fs";
import { extractWikilinks, slugifyNoteTitle } from "@/lib/notes/wikilinks";

export interface GraphNode {
  id: string;
  label: string;
  type: "note" | "habit" | "goal" | "task";
  group?: number;
}

export interface GraphLink {
  source: string;
  target: string;
  label?: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

/**
 * Fetch the full knowledge graph from Neo4j.
 * Falls back to filesystem wikilink parsing if Neo4j is unavailable.
 */
export async function getGraph(): Promise<GraphData> {
  const client = getNeo4jClient();

  if (client) {
    try {
      // Query returns slugs and labels directly — avoids dealing
      // with Node/Relationship objects from neo4j-driver toObject().
      const result = await client.run(`
        MATCH (n)
        OPTIONAL MATCH (n)-[r:LINKS_TO]->(m)
        RETURN n.slug AS ns, n.title AS nt, labels(n)[0] AS nl,
               m.slug AS ms, m.title AS mt, labels(m)[0] AS ml
      `);

      const nodeMap = new Map<string, GraphNode>();
      const linkSet = new Set<string>();

      for (const record of result.records) {
        const row = record as Record<string, unknown>;

        // Source node (always present)
        const ns = row.ns as string;
        if (ns && !nodeMap.has(ns)) {
          nodeMap.set(ns, {
            id: ns,
            label: (row.nt as string) ?? ns,
            type: nodeTypeFromLabel(row.nl as string),
          });
        }

        // Target node (null when OPTIONAL MATCH finds nothing)
        const ms = row.ms as string | null;
        if (ms && !nodeMap.has(ms)) {
          nodeMap.set(ms, {
            id: ms,
            label: (row.mt as string) ?? ms,
            type: nodeTypeFromLabel(row.ml as string),
          });
        }

        // Relationship link (only when target exists)
        if (ns && ms) {
          const linkKey = `${ns}-${ms}`;
          if (!linkSet.has(linkKey)) {
            linkSet.add(linkKey);
          }
        }
      }

      const links: GraphLink[] = Array.from(linkSet).map((key) => {
        const [source, target] = key.split("-");
        return { source: source!, target: target!, label: "links to" };
      });

      return {
        nodes: Array.from(nodeMap.values()),
        links,
      };
    } catch {
      // Fall through to filesystem fallback
    }
  }

  // Fallback: parse wikilinks from filesystem
  return getGraphFromFilesystem();
}

async function getGraphFromFilesystem(): Promise<GraphData> {
  const notes = await listNoteFiles();
  const nodes: GraphNode[] = notes.map((note) => ({
    id: note.slug,
    label: note.title,
    type: "note",
  }));

  const links: GraphLink[] = [];

  for (const note of notes) {
    const fullNote = await readNoteFile(note.slug);
    if (!fullNote?.content) continue;
    const rawLinks = extractWikilinks(fullNote.content);
    for (const link of rawLinks) {
      const targetSlug = slugifyNoteTitle(link);
      if (targetSlug && nodes.some((n) => n.id === targetSlug)) {
        links.push({
          source: note.slug,
          target: targetSlug,
          label: "links to",
        });
      }
    }
  }

  // Goals + habit/note links, tasks
  try {
    const { listGoals } = await import("@/lib/goals/fs");
    const { listHabits } = await import("@/lib/habits/fs");
    const { listTasks } = await import("@/lib/tasks/fs");
    const goals = await listGoals();
    const habits = await listHabits();
    const tasks = await listTasks();

    for (const goal of goals) {
      nodes.push({ id: `goal:${goal.slug}`, label: goal.title, type: "goal" });
      for (const habitSlug of goal.linkedHabits) {
        const habit = habits.find((h) => h.slug === habitSlug);
        if (habit && !nodes.some((n) => n.id === habitSlug && n.type === "habit")) {
          nodes.push({ id: habitSlug, label: habit.title, type: "habit" });
        }
        links.push({
          source: habitSlug,
          target: `goal:${goal.slug}`,
          label: "supports",
        });
      }
      for (const noteSlug of goal.linkedNotes) {
        const note = nodes.find((n) => n.id === noteSlug);
        if (note) {
          links.push({
            source: noteSlug,
            target: `goal:${goal.slug}`,
            label: "supports",
          });
        }
      }
    }

    for (const task of tasks) {
      if (!task.goalSlug) continue;
      const goalId = `goal:${task.goalSlug}`;
      if (!nodes.some((n) => n.id === goalId)) {
        const goal = goals.find((g) => g.slug === task.goalSlug);
        if (goal) nodes.push({ id: goalId, label: goal.title, type: "goal" });
      }
      nodes.push({ id: `task:${task.id}`, label: task.title, type: "task" });
      links.push({
        source: `task:${task.id}`,
        target: goalId,
        label: "supports",
      });
    }
  } catch {
    // goals optional
  }

  return { nodes, links };
}

function nodeTypeFromLabel(label: string | undefined): GraphNode["type"] {
  const l = (label ?? "Note").toLowerCase();
  if (l === "habit") return "habit";
  if (l === "goal") return "goal";
  if (l === "task") return "task";
  return "note";
}

/**
 * Fetch the full graph from Neo4j for the interactive explorer.
 * Returns all nodes and their relationships.
 */
export async function fetchFullGraph(): Promise<GraphData> {
  const client = getNeo4jClient();
  if (!client) return { nodes: [], links: [] };

  try {
    const result = await client.run(
      `MATCH (n)-[r:LINKS_TO]->(m)
       RETURN n.slug AS sourceId,
              labels(n)[0] AS sourceType,
              n.title AS sourceTitle,
              m.slug AS targetId,
              labels(m)[0] AS targetType,
              m.title AS targetTitle,
              type(r) AS relType`
    );

    const nodeMap = new Map<string, GraphNode>();
    const links: GraphLink[] = [];

    for (const record of result.records) {
      const row = record as Record<string, unknown>;
      const sourceId = row.sourceId as string;
      const sourceType = ((row.sourceType as string) ?? "Note").toLowerCase();
      const sourceTitle = row.sourceTitle as string;
      const targetId = row.targetId as string;
      const targetType = ((row.targetType as string) ?? "Note").toLowerCase();
      const targetTitle = row.targetTitle as string;

      if (!nodeMap.has(sourceId)) {
        nodeMap.set(sourceId, {
          id: sourceId,
          label: sourceTitle || sourceId,
          type: sourceType === "habit" ? "habit" : "note",
        });
      }
      if (!nodeMap.has(targetId)) {
        nodeMap.set(targetId, {
          id: targetId,
          label: targetTitle || targetId,
          type: targetType === "habit" ? "habit" : "note",
        });
      }
      links.push({ source: sourceId, target: targetId, label: row.relType as string });
    }

    // Also fetch isolated nodes (no relationships)
    const isolatedResult = await client.run(
      `MATCH (n)
       WHERE NOT (n)--()
       RETURN n.slug AS id, labels(n)[0] AS type, n.title AS title`
    );
    for (const record of isolatedResult.records) {
      const row = record as Record<string, unknown>;
      const id = row.id as string;
      if (!nodeMap.has(id)) {
        const type = ((row.type as string) ?? "Note").toLowerCase();
        nodeMap.set(id, {
          id,
          label: (row.title as string) || id,
          type: type === "habit" ? "habit" : "note",
        });
      }
    }

    return {
      nodes: Array.from(nodeMap.values()),
      links,
    };
  } catch (error) {
    console.error("Graph fetch error:", error);
    return { nodes: [], links: [] };
  }
}

/**
 * Search nodes by name/title (fuzzy).
 */
export async function searchNodes(query: string): Promise<GraphNode[]> {
  const client = getNeo4jClient();
  if (!client) return [];

  try {
    const result = await client.run(
      `MATCH (n)
       WHERE n.title CONTAINS $query OR n.slug CONTAINS $query
       RETURN n.slug AS id, labels(n)[0] AS type, n.title AS title
       LIMIT 20`,
      { query }
    );

    return (result.records as Record<string, unknown>[]).map((row) => ({
      id: row.id as string,
      label: (row.title as string) || (row.id as string),
      type: ((row.type as string)?.toLowerCase() ?? "note") as "note" | "habit",
    }));
  } catch {
    return [];
  }
}

/**
 * Find the shortest path between two nodes.
 */
export async function findPath(
  sourceSlug: string,
  targetSlug: string
): Promise<{ nodes: GraphNode[]; links: GraphLink[] } | null> {
  const client = getNeo4jClient();
  if (!client) return null;

  try {
    const result = await client.run(
      `MATCH path = shortestPath(
         (a {slug: $source})-[*..10]-(b {slug: $target})
       )
       RETURN [n IN nodes(path) | {
         id: n.slug,
         title: n.title,
         type: head(labels(n))
       }] AS nodeList,
       [r IN relationships(path) | {
         source: startNode(r).slug,
         target: endNode(r).slug
       }] AS relList`,
      { source: sourceSlug, target: targetSlug }
    );

    if (result.records.length === 0) return null;
    const row = result.records[0] as Record<string, unknown>;

    const nodeList = (row.nodeList as Array<Record<string, unknown>>) ?? [];
    const relList = (row.relList as Array<Record<string, unknown>>) ?? [];

    if (nodeList.length === 0) return null;

    const pathNodes: GraphNode[] = nodeList.map((n) => ({
      id: n.id as string,
      label: (n.title as string) || (n.id as string),
      type: ((n.type as string)?.toLowerCase().includes("habit")
        ? "habit"
        : "note") as "note" | "habit",
    }));

    const pathLinks: GraphLink[] = relList.map((r) => ({
      source: r.source as string,
      target: r.target as string,
    }));

    return { nodes: pathNodes, links: pathLinks };
  } catch (error) {
    console.error("Path find error:", error);
    return null;
  }
}

/**
 * Get neighbors of a specific node (for expand/collapse).
 */
export async function getNodeNeighbors(
  slug: string
): Promise<{ nodes: GraphNode[]; links: GraphLink[] }> {
  const client = getNeo4jClient();
  if (!client) return { nodes: [], links: [] };

  try {
    const result = await client.run(
      `MATCH (n {slug: $slug})-[r]-(m)
       RETURN m.slug AS id,
              labels(m)[0] AS type,
              m.title AS title,
              type(r) AS relType,
              n.slug AS sourceId`,
      { slug }
    );

    const nodes: GraphNode[] = [];
    const links: GraphLink[] = [];
    const seen = new Set<string>();

    for (const record of result.records) {
      const row = record as Record<string, unknown>;
      const id = row.id as string;
      if (!seen.has(id)) {
        seen.add(id);
        nodes.push({
          id,
          label: (row.title as string) || id,
          type: ((row.type as string)?.toLowerCase().includes("habit")
            ? "habit"
            : "note") as "note" | "habit",
        });
      }
      links.push({
        source: slug,
        target: id,
        label: row.relType as string,
      });
    }

    return { nodes, links };
  } catch {
    return { nodes: [], links: [] };
  }
}
