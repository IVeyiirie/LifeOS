import { NextResponse } from "next/server";
import { z } from "zod";
import {
  runHarnessTurnStream,
  type HarnessStreamEvent,
} from "@/lib/agents/harness/run";

const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(10000),
});

const runRequestSchema = z.object({
  message: z.string().min(1).max(10000),
  history: z.array(chatMessageSchema).max(200).optional(),
  source: z.enum(["chat", "command-palette", "day-engine", "floating"]).optional(),
  continuation: z.boolean().optional(),
});

const encoder = new TextEncoder();

function harnessEventToSSE(event: HarnessStreamEvent): string | null {
  switch (event.type) {
    case "status":
      return `data: ${JSON.stringify({ type: "status", message: event.message })}\n\n`;
    case "token":
      return `data: ${JSON.stringify({ type: "token", token: event.token })}\n\n`;
    case "sessionSummary":
      return `data: ${JSON.stringify({ type: "sessionSummary", sessionSummary: { summary: event.summary, compressedMessageCount: event.compressedMessageCount } })}\n\n`;
    case "proposedActions":
      return `data: ${JSON.stringify({ type: "proposedActions", proposedActions: event.proposedActions })}\n\n`;
    case "agentQuestions":
      return `data: ${JSON.stringify({ type: "agentQuestions", agentQuestions: event.agentQuestions })}\n\n`;
    case "error":
      return `data: ${JSON.stringify({ type: "error", error: event.error })}\n\n`;
    default:
      return null;
  }
}

export async function POST(request: Request) {
  const json: unknown = await request.json().catch(() => null);
  const parsed = runRequestSchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { message, history, continuation } = parsed.data;

  const sseStream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        await runHarnessTurnStream(
          message,
          history ?? [],
          (event) => {
          const line = harnessEventToSSE(event);
          if (line) controller.enqueue(encoder.encode(line));
        },
          { continuation: continuation ?? false },
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (error) {
        const errMsg = error instanceof Error ? error.message : "Harness failed";
        console.error("Agent harness error:", error);
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "error", error: errMsg })}\n\n`,
          ),
        );
        controller.close();
      }
    },
  });

  return new Response(sseStream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
