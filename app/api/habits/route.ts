import { NextRequest, NextResponse } from "next/server";
import { listHabits, writeHabit, createHabitSchema } from "@/lib/habits";
import { upsertHabit } from "@/lib/db/postgres/habits";

export async function GET() {
  try {
    const habits = await listHabits();
    return NextResponse.json({ habits });
  } catch (error) {
    console.error("Habits list error:", error);
    return NextResponse.json(
      { error: "Failed to list habits" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createHabitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid habit data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { title, slug: customSlug, ...rest } = parsed.data;

    // Auto-generate slug from title if not provided
    const slug = customSlug ?? title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

    const habit: import("@/lib/habits").Habit = {
      title,
      slug,
      description: rest.description ?? "",
      frequency: rest.frequency ?? "daily",
      target: rest.target ?? 1,
      icon: rest.icon ?? "📝",
      color: rest.color ?? "#8B5CF6",
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
    };

    await writeHabit(habit);
    // Best-effort Postgres sync
    const pgSync = await upsertHabit(habit);
    return NextResponse.json(
      { habit, sync: { fs: true, pg: pgSync.ok } },
      { status: 201 },
    );
  } catch (error) {
    console.error("Habit create error:", error);
    return NextResponse.json(
      { error: "Failed to create habit" },
      { status: 500 },
    );
  }
}
