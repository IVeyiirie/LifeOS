/**
 * Knowledge Consolidation Agent
 *
 * Reads recently modified notes, detects connections, suggests graph edges,
 * and produces a daily knowledge digest via Hindsight memory.
 *
 * Phase 5b — Life OS Agent Runtime
 */

import { registerAgent } from "@/lib/agents/runtime";
import type { AgentContext } from "@/lib/agents/runtime";
import { writeMemory } from "@/lib/agents/memory";
import { consolidateAgentMemories } from "@/lib/agents/memory-consolidation";
import { listNoteFiles, readNoteFile } from "@/lib/notes/fs";
import { chatComplete } from "@/lib/ai/deepseek";
import type { ChatMessage } from "@/lib/ai/deepseek";

// ── Constants ───────────────────────────────────────────────────────

const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_NOTES_TO_ANALYZE = 10;
const MAX_CONTENT_CHARS = 2000;

// ── Prompt ──────────────────────────────────────────────────────────

const CONSOLIDATION_SYSTEM_PROMPT =
  "You are a knowledge consolidation AI. Always respond in valid JSON.";

const CONSOLIDATION_USER_PROMPT = `You are a knowledge consolidation AI. Analyze these recently modified notes and identify:

1. **Connections**: How do these notes relate to each other? What ideas appear in multiple notes?
2. **Graph edges**: Suggest [[wikilink]] connections between notes that should be linked
3. **Overlaps**: Any duplicate or overlapping content that could be consolidated
4. **Themes**: What topics or themes emerge from today's notes?

Notes to analyze:
{{NOTES_CONTEXT}}

Respond in this JSON format:
{
  "connections": [{ "from": "slug1", "to": "slug2", "reason": "why they're connected" }],
  "themes": ["theme1", "theme2"],
  "overlaps": [{ "notes": ["slug1", "slug2"], "description": "what overlaps" }],
  "summary": "Brief summary of today's knowledge activity (under 200 chars)"
}`;

// ── Helpers ──────────────────────────────────────────────────────────

/**
 * Parse JSON from a Deepseek response, handling markdown-wrapped output.
 */
function parseJsonResponse(text: string): Record<string, unknown> {
  // Try extracting from ```json ... ``` code block first
  const codeBlockMatch = text.match(/```(?:json)?\n?([\s\S]*?)\n?```/);
  if (codeBlockMatch) {
    try {
      if (codeBlockMatch[1]) return JSON.parse(codeBlockMatch[1].trim());
    } catch {
      // Fall through to bare object extraction
    }
  }

  // Try finding the first top-level JSON object/array
  const objectMatch = text.match(/\{[\s\S]*\}/);
  if (objectMatch) {
    try {
      return JSON.parse(objectMatch[0]);
    } catch {
      // Fall through
    }
  }

  return {};
}

// ── Agent Registration ──────────────────────────────────────────────

registerAgent("consolidation", async (ctx: AgentContext) => {
  ctx.log("Starting daily knowledge consolidation...");

  // 1. List all notes
  const notes = await listNoteFiles();
  ctx.log(`Found ${notes.length} total notes`);

  // 2. Filter to recently modified notes
  const cutoff = Date.now() - RECENT_WINDOW_MS;
  const recentNotes = notes.filter((n) => {
    const modTime = new Date(n.updatedAt).getTime();
    return modTime > cutoff;
  });
  ctx.log(`Found ${recentNotes.length} recently modified notes`);

  if (recentNotes.length === 0) {
    await writeMemory({
      agentId: "consolidation",
      type: "summary",
      content: "Daily consolidation: no recently modified notes to process.",
      tags: ["daily", "consolidation"],
    });

    return {
      success: true,
      summary: "No recently modified notes to consolidate",
      observations: 1,
    };
  }

  // 3. Read recent note contents (capped to avoid token limits)
  const recentContents: Array<{ slug: string; title: string; content: string }> = [];
  for (const note of recentNotes.slice(0, MAX_NOTES_TO_ANALYZE)) {
    const full = await readNoteFile(note.slug);
    if (full?.content) {
      recentContents.push({
        slug: note.slug,
        title: note.title,
        content: full.content.slice(0, MAX_CONTENT_CHARS),
      });
    }
  }

  ctx.log(`Read ${recentContents.length} note contents for analysis`);

  // 4. Build prompt for Deepseek
  const notesContext = recentContents
    .map((n) => `--- ${n.title} (${n.slug}) ---\n${n.content}`)
    .join("\n\n");

  const messages: ChatMessage[] = [
    { role: "system", content: CONSOLIDATION_SYSTEM_PROMPT },
    { role: "user", content: CONSOLIDATION_USER_PROMPT.replace("{{NOTES_CONTEXT}}", notesContext) },
  ];

  // 5. Call Deepseek
  const aiResponse = await chatComplete(messages);

  if (!aiResponse) {
    ctx.log("Deepseek returned null — possibly misconfigured or unavailable");

    await writeMemory({
      agentId: "consolidation",
      type: "error",
      content: "Consolidation skipped: Deepseek API unavailable or not configured",
      tags: ["error", "config"],
    });

    return {
      success: false,
      summary: "Deepseek API unavailable",
      error: "chatComplete returned null",
    };
  }

  // 6. Parse the analysis
  const analysis = parseJsonResponse(aiResponse);
  const connections = (analysis.connections as Array<Record<string, string>>) ?? [];
  const themes = (analysis.themes as string[]) ?? [];
  const overlaps = (analysis.overlaps as Array<{ notes: string[]; description: string }>) ?? [];
  const summary = (analysis.summary as string) ?? "";

  ctx.log(`Analysis parsed: ${connections.length} connections, ${themes.length} themes, ${overlaps.length} overlaps`);

  // 7. Write findings to Hindsight memory
  let observationCount = 0;

  // 7a. Write each connection
  for (const conn of connections) {
    await writeMemory({
      agentId: "consolidation",
      type: "connection",
      content: `Connection discovered: "${conn.from}" → "${conn.to}" — ${conn.reason ?? ""}`,
      tags: ["connection", "graph"],
      metadata: { ...conn, consolidatedAt: new Date().toISOString() },
    });
    observationCount++;
  }

  // 7b. Write themes as an insight
  if (themes.length > 0) {
    await writeMemory({
      agentId: "consolidation",
      type: "insight",
      content: `Today's themes: ${themes.join(", ")}`,
      tags: ["theme", "summary"],
      metadata: { themes, consolidatedAt: new Date().toISOString() },
    });
    observationCount++;
  }

  // 7c. Write overlaps
  for (const overlap of overlaps) {
    await writeMemory({
      agentId: "consolidation",
      type: "observation",
      content: `Potential overlap: ${overlap.description} in notes: ${(overlap.notes ?? []).join(", ")}`,
      tags: ["overlap", "dedup"],
      metadata: { ...overlap, consolidatedAt: new Date().toISOString() },
    });
    observationCount++;
  }

  // 7d. Write daily summary
  await writeMemory({
    agentId: "consolidation",
    type: "summary",
    content: `Daily consolidation summary: ${summary || "No summary generated"}`,
    tags: ["daily", "consolidation"],
    metadata: {
      notesAnalyzed: recentContents.length,
      totalNotes: notes.length,
      connectionsFound: connections.length,
      themesFound: themes.length,
      overlapsFound: overlaps.length,
      consolidatedAt: new Date().toISOString(),
    },
  });
  observationCount++;

  // 8. Hindsight memory consolidation (reflect + weekly synthesis)
  ctx.log("Running Hindsight memory consolidation...");
  const memoryResult = await consolidateAgentMemories({ agentId: "consolidation" });
  if (memoryResult.synthesis) {
    ctx.log(`Memory synthesis: ${memoryResult.synthesis.slice(0, 120)}...`);
    observationCount++;
  } else if (memoryResult.error) {
    ctx.log(`Memory consolidation skipped: ${memoryResult.error}`);
  }

  ctx.log(`Complete: ${observationCount} observations written`);
  return {
    success: true,
    summary: summary || `Analyzed ${recentContents.length} notes, found ${connections.length} connections`,
    observations: observationCount,
  };
});
