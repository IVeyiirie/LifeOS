import { NextRequest, NextResponse } from "next/server";
import { readTask, writeTask, deleteTask, updateTaskSchema } from "@/lib/tasks";
import { syncTaskToGraph, unlinkTaskFromGraph } from "@/lib/goals/graph-sync";
import { resolveAutoSync } from "@/lib/api/auto-sync";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const task = await readTask(id);
  if (!task) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }
  return NextResponse.json({ task });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const existing = await readTask(id);
  if (!existing) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = updateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid task data", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const task = await writeTask({ ...existing, ...parsed.data, id });
  if (resolveAutoSync()) {
    await syncTaskToGraph(task);
  }
  return NextResponse.json({ task });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const ok = await deleteTask(id);
  if (!ok) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }
  if (resolveAutoSync()) {
    await unlinkTaskFromGraph(id);
  }
  return NextResponse.json({ deleted: true });
}
