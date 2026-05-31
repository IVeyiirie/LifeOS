import { NextRequest, NextResponse } from "next/server";
import {
  readHabit,
  getLog,
  appendLog,
  logHabitSchema,
} from "@/lib/habits";
import { upsertHabitLog } from "@/lib/db/postgres/habits";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const habit = await readHabit(slug);
  if (!habit) {
    return NextResponse.json({ error: "Habit not found" }, { status: 404 });
  }

  // Get today's date in local timezone
  const today = new Date().toISOString().split("T")[0]!;
  const logs = await getLog(today);

  return NextResponse.json({
    habit,
    todayLog: logs.find((l) => l.habitSlug === slug) ?? null,
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  const habit = await readHabit(slug);
  if (!habit) {
    return NextResponse.json({ error: "Habit not found" }, { status: 404 });
  }

  try {
    const body = await request.json();
    const parsed = logHabitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid log data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const date = parsed.data.date ?? new Date().toISOString().split("T")[0]!;
    const logEntry = {
      date,
      habitSlug: slug,
      completed: parsed.data.completed,
      count: parsed.data.count,
      note: parsed.data.note ?? "",
      mood: parsed.data.mood,
    };

    await appendLog(date, logEntry);
    // Best-effort Postgres sync
    const pgSync = await upsertHabitLog(logEntry);

    return NextResponse.json({
      success: true,
      sync: { fs: true, pg: pgSync.ok },
    });
  } catch (error) {
    console.error("Habit log error:", error);
    return NextResponse.json(
      { error: "Failed to log habit" },
      { status: 500 },
    );
  }
}
