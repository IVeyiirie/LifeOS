import { NextRequest, NextResponse } from "next/server";
import { readRoutine, writeRoutine, deleteRoutine } from "@/lib/routines";
import { routineSchema } from "@/lib/routines/schemas";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const routine = await readRoutine(id);
  if (!routine) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ routine });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const existing = await readRoutine(id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json();
  const merged = { ...existing, ...body, id };
  const parsed = routineSchema.safeParse(merged);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid routine" }, { status: 400 });
  }

  const routine = await writeRoutine(parsed.data);
  return NextResponse.json({ routine });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!(await deleteRoutine(id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
