/**
 * General Chat API — POST /api/ai/chat
 *
 * Stateless streaming chat with the AI assistant.
 * Accepts a message and optional history, returns SSE response.
 *
 * Request body:
 *   { message: string, history?: { role: "user" | "assistant", content: string }[] }
 */

import { NextResponse } from "next/server";
import { z } from "zod";
import { generalChat } from "@/lib/ai/tutor";

// ── Schema ───────────────────────────────────────────────

const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(10000),
});

const chatRequestSchema = z.object({
  message: z.string().min(1).max(10000),
  history: z.array(chatMessageSchema).max(100).optional(),
});

// ── SSE Helper ───────────────────────────────────────────

const encoder = new TextEncoder();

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
  const parsed = chatRequestSchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { message, history } = parsed.data;

  try {
    const tokenStream = await generalChat(message, history);
    const sseStream = tokenStreamToSSE(tokenStream);

    return new Response(sseStream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    const errMsg =
      error instanceof Error ? error.message : "Chat failed";
    console.error("AI chat error:", error);
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
