import { getNeo4jClient } from "@/lib/db/neo4j";
import { listNoteFiles, readNoteFile } from "@/lib/notes/fs";
import { extractWikilinks, slugifyNoteTitle } from "@/lib/notes/wikilinks";

export interface GraphNode {
  id: string;
  label: string;
  type: "note" | "habit";
}

export interface GraphEdge {
  source: string;
  target: string;
  label: string;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

/**
 * Fetch the full knowledge graph from Neo4j.
 * Falls back to filesystem wikilink parsing if Neo4j is unavailable.
 */
export async function getGraph(): Promise<GraphData> {
  const client = getNeo4jClient();

  if (client) {
    try {
      const result = await client.run(`
        MATCH (n)
        OPTIONAL MATCH (n)-[r:LINKS_TO]->(m)
        RETURN n, r, m
      `);

      const nodeMap = new Map<string, GraphNode>();
      const edgeSet = new Set<string>();

      for (const record of result.records) {
        const typedRecord = record as Record<string, unknown>;
        const n = typedRecord["n"] as Record<string, unknown> | undefined;
        if (n?.slug && !nodeMap.has(n.slug as string)) {
          nodeMap.set(n.slug as string, {
            id: n.slug as string,
            label: (n.title as string) ?? (n.slug as string),
            type: (n.labels as string[])?.includes?.("Habit") ? "habit" : "note",
          });
        }

        const m = typedRecord["m"] as Record<string, unknown> | undefined;
        if (m?.slug && !nodeMap.has(m.slug as string)) {
          nodeMap.set(m.slug as string, {
            id: m.slug as string,
            label: (m.title as string) ?? (m.slug as string),
            type: (m.labels as string[])?.includes?.("Habit") ? "habit" : "note",
          });
        }

        const r = typedRecord["r"] as Record<string, unknown> | undefined;
        if (r?.source && r?.target) {
          const edgeKey = `${r.source}-${r.target}`;
          if (!edgeSet.has(edgeKey)) {
            edgeSet.add(edgeKey);
          }
        }
      }

      const edges: GraphEdge[] = Array.from(edgeSet).map((key) => {
        const [source, target] = key.split("-");
        return { source: source!, target: target!, label: "links to" };
      });

      return {
        nodes: Array.from(nodeMap.values()),
        edges,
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

  const edges: GraphEdge[] = [];

  for (const note of notes) {
    const fullNote = await readNoteFile(note.slug);
    if (!fullNote?.content) continue;
    const links = extractWikilinks(fullNote.content);
    for (const link of links) {
      const targetSlug = slugifyNoteTitle(link);
      if (targetSlug && nodes.some((n) => n.id === targetSlug)) {
        edges.push({
          source: note.slug,
          target: targetSlug,
          label: "links to",
        });
      }
    }
  }

  return { nodes, edges };
}
