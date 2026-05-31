/**
 * AI Tutoring API — POST /api/ai/tutor
 *
 * Actions:
 *   { action: "start", noteSlug: string } — Start a new tutoring session
 *   { action: "chat", sessionId: string, message: string } — Streaming chat in session
 *   { action: "quiz", noteSlug: string } — Generate quiz questions from note
 *   { action: "general", message: string } — General assistant chat (streaming)
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import {
  startTutorSession,
  tutorChat,
  generateQuiz,
  generalChat,
} from "@/lib/ai/tutor";

// ── Request Schema ───────────────────────────────────────

const startSchema = z.object({
  action: z.literal("start"),
  noteSlug: z.string().min(1).max(120),
});

const chatSchema = z.object({
  action: z.literal("chat"),
  sessionId: z.string().min(1),
  message: z.string().min(1).max(10000),
});

const quizSchema = z.object({
  action: z.literal("quiz"),
  noteSlug: z.string().min(1).max(120),
});

const generalSchema = z.object({
  action: z.literal("general"),
  message: z.string().min(1).max(10000),
});

const tutorRequestSchema = z.discriminatedUnion("action", [
  startSchema,
  chatSchema,
  quizSchema,
  generalSchema,
]);

// ── SSE Streaming Helpers ────────────────────────────────

const encoder = new TextEncoder();

/**
 * Convert a ReadableStream<string> (token stream) into an SSE response.
 */
function tokenStreamToSSE(
  tokenStream: ReadableStream<string>,
): ReadableStream<Uint8Array> {
  const reader = tokenStream.getReader();

  return new ReadableStream({
    async start(controller) {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            break;
          }
          const payload = JSON.stringify({ token: value });
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        }
        controller.close();
      } catch (error) {
        const errMsg =
          error instanceof Error ? error.message : "Stream error";
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: errMsg })}\n\n`),
        );
        controller.close();
      } finally {
        reader.releaseLock();
      }
    },
  });
}

// ── Route Handler ────────────────────────────────────────

export async function POST(request: Request) {
  const json: unknown = await request.json().catch(() => null);
  const parsed = tutorRequestSchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;

  try {
    switch (data.action) {
      case "start": {
        const result = await startTutorSession(data.noteSlug);
        return NextResponse.json(result);
      }

      case "chat": {
        const tokenStream = await tutorChat(data.sessionId, data.message);
        const sseStream = tokenStreamToSSE(tokenStream);

        return new Response(sseStream, {
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          },
        });
      }

      case "quiz": {
        const result = await generateQuiz(data.noteSlug);
        return NextResponse.json(result);
      }

      case "general": {
        const tokenStream = await generalChat(data.message);
        const sseStream = tokenStreamToSSE(tokenStream);

        return new Response(sseStream, {
          headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
          },
        });
      }
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Internal server error";
    console.error("AI tutor error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
