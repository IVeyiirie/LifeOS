import type { SyncStepResult } from "@/lib/notes/sync";
import { getQdrantClient } from "@/lib/db/qdrant";
import { createHindsightClient } from "@/lib/ai/hindsight";

export type LearningIndexInput = {
  slug: string;
  title: string;
  content: string;
};

export async function indexNoteForLearning(
  input: LearningIndexInput,
): Promise<SyncStepResult> {
  const qdrant = getQdrantClient();
  const hindsight = createHindsightClient();

  const messages: string[] = [];

  if (qdrant) {
    try {
      await qdrant.getCollections();
    } catch (error) {
      messages.push(
        error instanceof Error ? error.message : "Qdrant check failed",
      );
    }
  } else {
    messages.push("Qdrant unavailable");
  }

  if (hindsight) {
    try {
      await hindsight.rememberNote({
        slug: input.slug,
        title: input.title,
        content: input.content,
      });
    } catch (error) {
      messages.push(
        error instanceof Error ? error.message : "Hindsight sync failed",
      );
    }
  } else {
    messages.push("Hindsight unavailable");
  }

  if (messages.length === 0) {
    return { store: "learning", ok: true };
  }

  return {
    store: "learning",
    ok: false,
    message: messages.join("; "),
  };
}

export async function recallLearningMemories(
  query: string,
  limit = 10,
): Promise<
  Array<{ id: string; text: string; type?: string | null; score?: number }>
> {
  const hindsight = createHindsightClient();
  if (!hindsight) return [];

  const { memories } = await hindsight.recall(query, { limit });
  return memories;
}
