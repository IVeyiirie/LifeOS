import { NextRequest, NextResponse } from "next/server";
import { listGoals, createGoal, createGoalSchema } from "@/lib/goals";
import { syncGoalToGraph } from "@/lib/goals/graph-sync";
import { resolveAutoSync } from "@/lib/api/auto-sync";

export async function GET() {
  try {
    const goals = await listGoals();
    return NextResponse.json({ goals });
  } catch (error) {
    console.error("Goals list error:", error);
    return NextResponse.json({ error: "Failed to list goals" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createGoalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid goal data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { title, slug: customSlug, ...rest } = parsed.data;
    const slug =
      customSlug ??
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    const goal = await createGoal({
      title,
      slug,
      description: rest.description ?? "",
      targetDate: rest.targetDate,
      linkedHabits: rest.linkedHabits ?? [],
      icon: rest.icon ?? "🎯",
      color: rest.color ?? "#3B82F6",
    });

    if (resolveAutoSync()) {
      await syncGoalToGraph(goal);
    }
    return NextResponse.json({ goal }, { status: 201 });
  } catch (error) {
    console.error("Goal create error:", error);
    return NextResponse.json({ error: "Failed to create goal" }, { status: 500 });
  }
}
