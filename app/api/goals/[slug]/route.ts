import { NextRequest, NextResponse } from "next/server";
import { readGoal, writeGoal, deleteGoal, updateGoalSchema } from "@/lib/goals";
import { syncGoalToGraph } from "@/lib/goals/graph-sync";
import { resolveAutoSync } from "@/lib/api/auto-sync";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const goal = await readGoal(slug);
  if (!goal) {
    return NextResponse.json({ error: "Goal not found" }, { status: 404 });
  }
  return NextResponse.json({ goal });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const existing = await readGoal(slug);
  if (!existing) {
    return NextResponse.json({ error: "Goal not found" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = updateGoalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid goal data", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const goal = await writeGoal({ ...existing, ...parsed.data, slug });
  if (resolveAutoSync()) {
    await syncGoalToGraph(goal);
  }
  return NextResponse.json({ goal });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const ok = await deleteGoal(slug);
  if (!ok) {
    return NextResponse.json({ error: "Goal not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
