/**
 * AI Tutoring Module
 *
 * Provides Socratic-method tutoring sessions grounded in note content,
 * quiz generation from notes, and general assistant chat.
 *
 * Session state is stored ephemerally in-memory (Map-based).
 */

import { readNoteFile } from "@/lib/notes";
import { chatStream, chatComplete } from "@/lib/ai/deepseek";
import { createHindsightClient } from "@/lib/ai/hindsight";
import {
  TUTOR_SYSTEM_PROMPT,
  QUIZ_GENERATION_PROMPT,
  GENERAL_ASSISTANT_PROMPT,
  FLASHCARD_GENERATION_PROMPT,
} from "@/lib/ai/prompts";
import type { ChatMessage } from "@/lib/ai/deepseek";

// ── Types ───────────────────────────────────────────────

export interface TutorSession {
  id: string;
  noteSlug: string;
  noteTitle: string;
  noteContent: string;
  history: ChatMessage[];
  createdAt: number;
}

export type QuizQuestion = {
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
};

export type QuizResult = {
  questions: QuizQuestion[];
};

export type TutorAction =
  | { action: "start"; noteSlug: string }
  | { action: "chat"; sessionId: string; message: string }
  | { action: "quiz"; noteSlug: string }
  | { action: "general"; message: string };

export type TutorResponse =
  | { sessionId: string; noteTitle: string; initialMessage: string }
  | { type: "stream" }
  | { questions: QuizQuestion[] };

// ── Session Store ────────────────────────────────────────

const sessions = new Map<string, TutorSession>();

const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

function generateId(): string {
  return `tut_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function cleanupStaleSessions(): void {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (now - session.createdAt > SESSION_TIMEOUT_MS) {
      sessions.delete(id);
    }
  }
}

// ── Core Functions ───────────────────────────────────────

/**
 * Start a new tutoring session grounded in a note's content.
 * Reads the note, builds the system prompt, returns session info.
 */
export async function startTutorSession(
  noteSlug: string,
): Promise<TutorResponse> {
  const note = await readNoteFile(noteSlug);
  if (!note) {
    throw new Error(`Note "${noteSlug}" not found`);
  }

  // Extract key concepts for the initial message
  const conceptHint = extractConcepts(note.content);

  // Build system prompt with note content
  const systemPrompt = TUTOR_SYSTEM_PROMPT(note.title, note.content);

  // Optionally enrich with past memories from Hindsight
  const hindsight = createHindsightClient();
  let memoryContext = "";
  if (hindsight) {
    try {
      const { memories } = await hindsight.recall(note.title, {
        limit: 5,
        types: ["world", "experience", "observation"],
      });
      if (memories.length > 0) {
        memoryContext =
          "\n\n## Related Past Learnings\n" +
          memories
            .map((m, i) => `${i + 1}. ${m.text.slice(0, 500)}`)
            .join("\n");
      }
    } catch {
      // Gracefully ignore — Hindsight may be down
    }
  }

  const fullSystemPrompt = systemPrompt + memoryContext;

  // Create session
  const sessionId = generateId();
  cleanupStaleSessions();

  const initialMessage = `I've read your note about "${
    note.title
  }". Let's explore it together.${
    conceptHint
      ? ` I notice it covers topics like ${conceptHint}.`
      : ""
  } What would you like to understand better about this topic?`;

  const session: TutorSession = {
    id: sessionId,
    noteSlug: note.slug,
    noteTitle: note.title,
    noteContent: note.content,
    history: [{ role: "system", content: fullSystemPrompt }],
    createdAt: Date.now(),
  };

  sessions.set(sessionId, session);

  return {
    sessionId,
    noteTitle: note.title,
    initialMessage,
  };
}

/**
 * Send a message within an existing tutoring session.
 * Returns a streaming ReadableStream<string> of SSE-encoded tokens.
 */
export async function tutorChat(
  sessionId: string,
  message: string,
): Promise<ReadableStream<string>> {
  const session = sessions.get(sessionId);
  if (!session) {
    throw new Error(`Tutor session "${sessionId}" not found or expired`);
  }

  // Refresh session timeout
  session.createdAt = Date.now();

  // Add user message to history
  session.history.push({ role: "user", content: message });

  // Get stream from Deepseek (excludes system prompt from the messages array)
  const systemMessages = session.history.filter(
    (m) => m.role === "system",
  );
  const conversationMessages = session.history.filter(
    (m) => m.role !== "system",
  );

  const tokenStream = await chatStream([
    ...systemMessages,
    ...conversationMessages,
  ]);

  if (!tokenStream) {
    // Fallback if Deepseek is not configured — return a canned response
    const fallback = buildFallbackResponse(message, session);
    session.history.push({ role: "assistant", content: fallback });
    return createStaticStream(fallback);
  }

  // Wrap the token stream: accumulate tokens, then store in history
  const { readable, writable } = new TransformStream<string, string>();
  const writer = writable.getWriter();

  // Pipe tokens through an accumulator
  (async () => {
    const reader = tokenStream.getReader();
    let fullResponse = "";
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fullResponse += value;
        await writer.write(value);
      }
      session.history.push({ role: "assistant", content: fullResponse });
    } catch (error) {
      console.error("Tutor stream error:", error);
    } finally {
      await writer.close();
      reader.releaseLock();
    }
  })();

  return readable;
}

/**
 * Generate quiz questions from a note's content.
 */
export async function generateQuiz(
  noteSlug: string,
): Promise<QuizResult> {
  const note = await readNoteFile(noteSlug);
  if (!note) {
    throw new Error(`Note "${noteSlug}" not found`);
  }

  const prompt = QUIZ_GENERATION_PROMPT(note.title, note.content);

  const response = await chatComplete([
    { role: "system", content: "You are a quiz generation assistant that returns only valid JSON." },
    { role: "user", content: prompt },
  ]);

  if (!response) {
    // Fallback: return a simple quiz
    return {
      questions: [
        {
          question: `What is the main topic of "${note.title}"?`,
          options: [
            `A) ${note.title}`,
            "B) Unknown",
            "C) Not specified",
            "D) All of the above",
          ],
          correctIndex: 0,
          explanation: `The note is titled "${note.title}", making this the main topic.`,
        },
      ],
    };
  }

  try {
    // Strip markdown code fences if present
    const cleaned = response
      .replace(/```(?:json)?\s*/g, "")
      .trim();
    const parsed = JSON.parse(cleaned) as QuizResult;

    // Validate structure
    if (!parsed.questions || !Array.isArray(parsed.questions)) {
      throw new Error("Invalid quiz structure");
    }

    // Ensure each question has exactly 4 options and valid correctIndex
    parsed.questions = parsed.questions.slice(0, 5).map((q) => ({
      ...q,
      options: q.options.slice(0, 4) as [string, string, string, string],
      correctIndex: Math.min(Math.max(q.correctIndex, 0), 3),
    }));

    return parsed;
  } catch {
    // Parsing failed — return fallback quiz
    return {
      questions: [
        {
          question: `What key concept is explored in "${note.title}"?`,
          options: [
            `A) ${extractConcepts(note.content) || "The main subject"}`,
            "B) An unrelated topic",
            "C) Something else entirely",
            "D) Cannot determine from content",
          ],
          correctIndex: 0,
          explanation: `Based on the note content, the key concept relates to the main subject.`,
        },
      ],
    };
  }
}

/**
 * Stateless general assistant chat for the dashboard panel.
 * Returns a streaming ReadableStream<string>.
 */
export async function generalChat(
  message: string,
  history?: ChatMessage[],
): Promise<ReadableStream<string>> {
  const messages: ChatMessage[] = [
    { role: "system", content: GENERAL_ASSISTANT_PROMPT },
    ...(history ?? []),
    { role: "user", content: message },
  ];

  const tokenStream = await chatStream(messages);

  if (!tokenStream) {
    return createStaticStream(
      "I'm having trouble connecting to my AI backend. Please make sure the Deepseek API key is configured in your environment variables.",
    );
  }

  return tokenStream;
}

/**
 * Generate flashcards from a note's content using Deepseek.
 * Returns an array of { front, back } objects.
 * Falls back to a basic generation if AI is unavailable.
 */
export async function generateFlashcardsFromNote(
  noteSlug: string,
): Promise<Array<{ front: string; back: string }>> {
  const note = await readNoteFile(noteSlug);
  if (!note) {
    throw new Error(`Note "${noteSlug}" not found`);
  }

  try {
    const prompt = FLASHCARD_GENERATION_PROMPT(note.title, note.content);
    const response = await chatComplete([
      { role: "system", content: "You are a flashcard generation assistant. Generate high-quality study cards." },
      { role: "user", content: prompt },
    ]);

    if (!response) throw new Error("Empty response from AI");

    // Parse JSON from response (handle markdown code fences)
    const cleaned = response.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const cards = JSON.parse(cleaned);
    if (!Array.isArray(cards) || cards.length === 0) {
      throw new Error("Invalid flashcard format");
    }
    return cards.slice(0, 10).map((c: any) => ({
      front: String(c.front ?? "").slice(0, 200),
      back: String(c.back ?? "").slice(0, 500),
    }));
  } catch (error) {
    console.error("Flashcard generation failed:", error);
    // Fallback: extract sentences as basic flashcards
    const sentences = note.content
      .replace(/^#+\s+.*$/gm, "")
      .split(/[.!?]\s+/)
      .filter((s) => s.trim().length > 40)
      .slice(0, 5);
    return sentences.map((s) => ({
      front: `What is discussed in this note about "${note.title}"?`,
      back: s.trim().slice(0, 500),
    }));
  }
}

// ── Helpers ──────────────────────────────────────────────

/**
 * Extract a brief concept hint from note content.
 */
function extractConcepts(content: string): string {
  // Take the first few significant words from the second heading or first paragraph
  const lines = content
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith("#"));

  const firstRealLine = lines[0];
  if (!firstRealLine) return "";

  const words = firstRealLine
    .replace(/[^a-zA-Z\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 5);

  return words.length > 0 ? words.join(", ") : "";
}

/**
 * Build a fallback response when Deepseek is unavailable.
 */
function buildFallbackResponse(
  _message: string,
  session: TutorSession,
): string {
  const topic = session.noteTitle;
  return `I can see you're exploring ideas related to "${topic}". Since the AI backend is currently unavailable, I'll work with what I know from your note. 

Let me ask you: what aspect of this topic are you most curious about? Sometimes the best way to learn is to start with a single question and follow where it leads.

What's one thing about "${topic}" that you'd like to understand better?`;
}

/**
 * Create a static (non-streaming) ReadableStream from a single string.
 */
function createStaticStream(text: string): ReadableStream<string> {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(text);
      controller.close();
    },
  });
}

/**
 * Get a tutor session by ID (for external use, e.g., API routes).
 */
export function getSession(sessionId: string): TutorSession | undefined {
  return sessions.get(sessionId);
}
