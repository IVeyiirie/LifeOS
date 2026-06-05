import { recallLearningMemories } from "@/lib/ai/learning-index";
import type { MemorySearchResult } from "./schemas";

export async function searchMemory(
  query: string,
  limit: number,
  offset: number,
): Promise<{ results: MemorySearchResult[]; total: number }> {
  const memories = await recallLearningMemories(query, limit + offset);
  const sliced = memories.slice(offset, offset + limit);

  const results: MemorySearchResult[] = sliced.map((m, index) => ({
    id: m.id,
    text: m.text,
    type: m.type ?? undefined,
    score: m.score ?? Math.max(0.5, 1 - index * 0.05),
  }));

  return { results, total: memories.length };
}
