import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateFitnessCoachAdvice } from "@/lib/fitness/fitness-ai";

const bodySchema = z.object({
  date: z.string().optional(),
  question: z.string().max(500).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = bodySchema.safeParse(await request.json().catch(() => ({})));
    if (!body.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const date =
      body.data.date ?? new Date().toISOString().split("T")[0]!;
    const advice = await generateFitnessCoachAdvice(date, body.data.question);
    return NextResponse.json(advice);
  } catch (error) {
    console.error("Fitness AI error:", error);
    return NextResponse.json({ error: "Coach unavailable" }, { status: 500 });
  }
}
