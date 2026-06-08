/**
 * Hindsight memory consolidation — synthesizes recent agent memories
 * into durable insights via reflect + retain.
 */

import { createHindsightClient } from "@/lib/ai/hindsight";
import { writeMemory, queryMemory } from "@/lib/agents/memory";

export type MemoryConsolidationResult = {
  success: boolean;
  synthesis: string | null;
  memoriesReviewed: number;
  error?: string;
};

export async function consolidateAgentMemories(opts?: {
  agentId?: string;
  periodDays?: number;
}): Promise<MemoryConsolidationResult> {
  const agentId = opts?.agentId ?? "consolidation";
  const periodDays = opts?.periodDays ?? 7;

  const client = createHindsightClient();
  if (!client) {
    return {
      success: false,
      synthesis: null,
      memoriesReviewed: 0,
      error: "Hindsight unavailable",
    };
  }

  const recent = await queryMemory("recent insights goals habits patterns", {
    agentId,
    limit: 15,
  });

  const recall = await client.recall(
    `Life OS activity and personal patterns from the last ${periodDays} days`,
    { limit: 12, budget: "mid" },
  );

  const memoryTexts = [
    ...recent.map((m) => m.content),
    ...recall.memories.map((m) => m.text),
  ].filter(Boolean);

  if (memoryTexts.length === 0) {
    await writeMemory({
      agentId,
      type: "summary",
      content: `Memory consolidation (${periodDays}d): no memories to synthesize.`,
      tags: ["memory-consolidation", "weekly"],
    });
    return { success: true, synthesis: null, memoriesReviewed: 0 };
  }

  const context = memoryTexts.join("\n---\n").slice(0, 8000);

  const reflect = await client.reflect(
    `Synthesize the last ${periodDays} days of Life OS memories. Identify: (1) recurring themes, (2) contradictions or gaps, (3) one actionable focus for the coming week. Be concise.`,
    { budget: "mid", context },
  );

  const synthesis = reflect?.text?.trim() ?? null;

  if (synthesis) {
    await writeMemory({
      agentId,
      type: "insight",
      content: `Weekly memory synthesis: ${synthesis}`,
      tags: ["memory-consolidation", "weekly", "reflect"],
      metadata: {
        memoriesReviewed: memoryTexts.length,
        periodDays,
        consolidatedAt: new Date().toISOString(),
      },
    });

    await client.retain(
      [
        {
          content: synthesis,
          context: "Life OS weekly memory consolidation",
          document_id: `consolidation:weekly:${new Date().toISOString().slice(0, 10)}`,
          tags: ["life-os", "weekly-synthesis", "consolidation"],
          metadata: {
            source: "memory-consolidation",
            periodDays: String(periodDays),
          },
        },
      ],
      { async: true },
    );
  }

  return {
    success: true,
    synthesis,
    memoriesReviewed: memoryTexts.length,
  };
}
