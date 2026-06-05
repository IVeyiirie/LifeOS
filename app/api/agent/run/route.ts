import { NextResponse } from "next/server";
import { z } from "zod";
import { runHarnessTurn } from "@/lib/agents/harness";

const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(10000),
});

const runRequestSchema = z.object({
  message: z.string().min(1).max(10000),
  history: z.array(chatMessageSchema).max(200).optional(),
  source: z.enum(["chat", "command-palette", "day-engine", "floating"]).optional(),
});

const encoder = new TextEncoder();

function messageToSSEStream(
  message: string,
  proposedActions: unknown[],
  sessionSummary?: { summary: string; compressedMessageCount: number },
): ReadableStream<Uint8Array> {
  const words = message.split(/(\s+)/);

  return new ReadableStream({
    async start(controller) {
      try {
        if (sessionSummary) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ sessionSummary })}\n\n`,
            ),
          );
        }

        for (const chunk of words) {
          if (!chunk) continue;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ token: chunk })}\n\n`),
          );
          await new Promise((r) => setTimeout(r, 12));
        }

        if (proposedActions.length > 0) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ proposedActions })}\n\n`,
            ),
          );
        }

        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (error) {
        const errMsg = error instanceof Error ? error.message : "Stream error";
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: errMsg })}\n\n`),
        );
        controller.close();
      }
    },
  });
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

  const { message, history } = parsed.data;

  try {
    const result = await runHarnessTurn(message, history ?? []);
    const sseStream = messageToSSEStream(
      result.message,
      result.proposedActions,
      result.sessionSummary,
    );

    return new Response(sseStream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Harness failed";
    console.error("Agent harness error:", error);
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
