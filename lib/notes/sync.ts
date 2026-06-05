import { getPostgresClient } from "@/lib/db/postgres";
import { getNeo4jClient } from "@/lib/db/neo4j";
import { indexNoteForLearning } from "@/lib/ai/learning-index";
import { indexNoteVector } from "@/lib/search";
import { getNotesRootPath } from "@/lib/notes/fs";
import { extractWikilinks, slugifyNoteTitle } from "@/lib/notes/wikilinks";

export type SyncStepResult = {
  store: "postgres" | "neo4j" | "qdrant" | "learning";
  ok: boolean;
  message?: string;
};

export type NoteSyncInput = {
  slug: string;
  title: string;
  content: string;
  learningMode: boolean;
  autoSync: boolean;
};

async function syncPostgresMetadata(
  input: NoteSyncInput,
): Promise<SyncStepResult> {
  const client = getPostgresClient();
  if (!client) {
    return {
      store: "postgres",
      ok: false,
      message: "PostgreSQL unavailable",
    };
  }

  try {
    const filePath = `${getNotesRootPath()}/${input.slug}.md`;
    await client.query(
      `INSERT INTO notes (slug, title, file_path, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (slug)
       DO UPDATE SET title = EXCLUDED.title, file_path = EXCLUDED.file_path, updated_at = NOW()`,
      [input.slug, input.title, filePath],
    );
    return { store: "postgres", ok: true };
  } catch (error) {
    return {
      store: "postgres",
      ok: false,
      message: error instanceof Error ? error.message : "PostgreSQL sync failed",
    };
  }
}

async function syncNeo4jGraph(input: NoteSyncInput): Promise<SyncStepResult> {
  const client = getNeo4jClient();
  if (!client) {
    return { store: "neo4j", ok: false, message: "Neo4j unavailable" };
  }

  const targets = extractWikilinks(input.content).map((target) =>
    slugifyNoteTitle(target),
  );

  try {
    await client.run(
      `MERGE (n:Note {slug: $slug})
       SET n.title = $title, n.updatedAt = datetime()
       WITH n
       OPTIONAL MATCH (n)-[r:LINKS_TO]->()
       DELETE r`,
      { slug: input.slug, title: input.title },
    );

    for (const targetSlug of targets) {
      if (!targetSlug || targetSlug === input.slug) continue;

      // Check if the target is a habit
      const { readHabit } = await import("@/lib/habits");
      const habit = await readHabit(targetSlug);

      if (habit) {
        // Link to a Habit node
        await client.run(
          `MERGE (n:Note {slug: $slug})
           MERGE (t:Habit {slug: $target})
           SET t.title = $targetTitle
           MERGE (n)-[:LINKS_TO]->(t)`,
          { slug: input.slug, target: targetSlug, targetTitle: habit.title },
        );
      } else {
        // Link to a Note node
        await client.run(
          `MERGE (n:Note {slug: $slug})
           MERGE (t:Note {slug: $target})
           MERGE (n)-[:LINKS_TO]->(t)`,
          { slug: input.slug, target: targetSlug },
        );
      }
    }

    return { store: "neo4j", ok: true };
  } catch (error) {
    return {
      store: "neo4j",
      ok: false,
      message: error instanceof Error ? error.message : "Neo4j sync failed",
    };
  }
}

async function syncQdrantEmbedding(
  input: NoteSyncInput,
): Promise<SyncStepResult> {
  try {
    const ok = await indexNoteVector(input.slug, input.title, input.content);
    return {
      store: "qdrant",
      ok,
      message: ok ? undefined : "Qdrant indexing skipped (unavailable)",
    };
  } catch (error) {
    return {
      store: "qdrant",
      ok: false,
      message: error instanceof Error ? error.message : "Qdrant sync failed",
    };
  }
}

export async function syncNoteStores(
  input: NoteSyncInput,
): Promise<SyncStepResult[]> {
  if (!input.autoSync) {
    return [{ store: "postgres", ok: true, message: "Auto-sync disabled (local only)" }];
  }

  const results: SyncStepResult[] = [
    await syncPostgresMetadata(input),
    await syncNeo4jGraph(input),
    await syncQdrantEmbedding(input),
  ];

  if (input.learningMode) {
    results.push(await indexNoteForLearning(input));
  }

  return results;
}
