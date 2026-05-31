import { registerAgent } from "@/lib/agents/runtime";
import type { AgentContext } from "@/lib/agents/runtime";
import { writeMemory } from "@/lib/agents/memory";
import { chatComplete } from "@/lib/ai/deepseek";

registerAgent("learning", async (ctx: AgentContext) => {
  ctx.log("Starting learning companion analysis...");

  // 1. Get recent notes
  const { listNoteFiles, readNoteFile } = await import("@/lib/notes/fs");
  const notes = await listNoteFiles();

  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentNotes = notes.filter((n) => {
    const modTime = new Date(n.updatedAt).getTime();
    return modTime > oneDayAgo.getTime();
  });

  ctx.log(
    `Found ${recentNotes.length} recent notes out of ${notes.length} total`,
  );

  // 2. Read their full content
  const noteContents: Array<{
    slug: string;
    title: string;
    content: string;
  }> = [];
  for (const note of recentNotes.slice(0, 5)) {
    const full = await readNoteFile(note.slug);
    if (full?.content && full.content.length > 50) {
      noteContents.push({
        slug: note.slug,
        title: note.title,
        content: full.content.slice(0, 3000),
      });
    }
  }

  if (noteContents.length === 0) {
    ctx.log("No substantial recent notes to process");
    await writeMemory({
      agentId: "learning",
      type: "summary",
      content: "No recent notes with sufficient content for flashcard generation",
      tags: ["learning", "daily", "skipped"],
    });
    return {
      success: true,
      summary: "No notes with sufficient content for flashcard generation",
      observations: 0,
    };
  }

  // 3. Use AI to generate flashcards
  const notesForAI = noteContents
    .map((n) => `# ${n.title}\n${n.content}\n`)
    .join("\n---\n");

  const prompt = `You are a learning companion AI. Extract educational content from these notes and generate flashcards.

Notes to analyze:
${notesForAI}

For each flashcard, identify:
- Question (front of card)
- Answer (back of card)
- Topic tag (single word or short phrase)

Respond in JSON format only:
{
  "flashcards": [
    { "question": "Q1?", "answer": "A1", "topic": "topic-name" },
    { "question": "Q2?", "answer": "A2", "topic": "topic-name" }
  ],
  "knowledgeGaps": [
    "Topic mentioned but not explained in note X"
  ],
  "summary": "Brief summary of learning activity (under 100 chars)"
}

Generate up to 5 flashcards from the most educational content found.`;

  try {
    const aiResponse = await chatComplete([
      {
        role: "system",
        content:
          "You are a flashcard generation AI. Extract facts and generate Q&A pairs. Always respond in valid JSON.",
      },
      { role: "user", content: prompt },
    ]);

    if (!aiResponse) {
      throw new Error("Deepseek returned no response");
    }

    const responseText = aiResponse;

    let analysis: {
      flashcards?: Array<{ question: string; answer: string; topic: string }>;
      knowledgeGaps?: string[];
      summary?: string;
    };
    try {
      const jsonMatch =
        responseText.match(/```json\n([\s\S]*?)\n```/) ||
        responseText.match(/```\n([\s\S]*?)\n```/) ||
        responseText.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch
        ? jsonMatch[1] || jsonMatch[0]
        : responseText;
      analysis = JSON.parse(jsonStr);
    } catch {
      ctx.log("Failed to parse AI response as JSON, using fallback");
      analysis = { flashcards: [], knowledgeGaps: [], summary: "Parse failed" };
    }

    // 4. Create flashcards in the SRS system
    let cardsCreated = 0;
    const { createCard } = await import("@/lib/flashcards/fs");

    if (analysis.flashcards && Array.isArray(analysis.flashcards)) {
      for (const card of analysis.flashcards.slice(0, 10)) {
        try {
          await createCard({
            front: card.question,
            back: card.answer,
            tags: [card.topic || "auto-generated", "learning-agent"],
          });
          cardsCreated++;
        } catch (e: any) {
          ctx.log(`Failed to create card: ${e.message}`);
        }
      }
    }

    // 5. Write to Hindsight memory
    let observationCount = 0;

    if (cardsCreated > 0) {
      await writeMemory({
        agentId: "learning",
        type: "flashcard",
        content: `Auto-generated ${cardsCreated} flashcards from ${noteContents.length} notes`,
        tags: ["learning", "flashcards"],
        metadata: {
          cardsCreated,
          sourceNotes: noteContents.map((n) => n.slug),
        },
      });
      observationCount++;
    }

    if (analysis.knowledgeGaps && analysis.knowledgeGaps.length > 0) {
      for (const gap of analysis.knowledgeGaps) {
        await writeMemory({
          agentId: "learning",
          type: "knowledge_gap",
          content: gap,
          tags: ["learning", "knowledge-gap"],
        });
        observationCount++;
      }
    }

    await writeMemory({
      agentId: "learning",
      type: "summary",
      content:
        analysis.summary ||
        `Generated ${cardsCreated} flashcards from ${noteContents.length} notes`,
      tags: ["learning", "daily"],
      metadata: {
        cardsCreated,
        noteCount: noteContents.length,
        knowledgeGaps: analysis.knowledgeGaps?.length ?? 0,
      },
    });
    observationCount++;

    ctx.log(
      `Created ${cardsCreated} flashcards, ${observationCount} observations written`,
    );

    return {
      success: true,
      summary: `Generated ${cardsCreated} flashcards from ${noteContents.length} notes`,
      observations: observationCount,
    };
  } catch (error: any) {
    ctx.log(`Error: ${error.message}`);

    await writeMemory({
      agentId: "learning",
      type: "error",
      content: `Learning companion failed: ${error.message}`,
      metadata: { error: error.message },
    });

    return {
      success: false,
      summary: "Flashcard generation failed",
      error: error.message,
    };
  }
});
