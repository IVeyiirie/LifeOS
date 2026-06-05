import { NextRequest, NextResponse } from "next/server";
import { listTasks, createTask, createTaskSchema } from "@/lib/tasks";
import { syncTaskToGraph, unlinkTaskFromGraph } from "@/lib/goals/graph-sync";
import { resolveAutoSync } from "@/lib/api/auto-sync";

export async function GET() {
  try {
    const tasks = await listTasks();
    return NextResponse.json({ tasks });
  } catch (error) {
    console.error("Tasks list error:", error);
    return NextResponse.json({ error: "Failed to list tasks" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid task data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const task = await createTask(parsed.data);
    if (resolveAutoSync()) {
      await syncTaskToGraph(task);
    }
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    console.error("Task create error:", error);
    return NextResponse.json({ error: "Failed to create task" }, { status: 500 });
  }
}
