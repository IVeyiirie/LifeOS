import { NextRequest, NextResponse } from "next/server";
import { createRoutineSchema } from "@/lib/routines/schemas";
import {
  listRoutines,
  createRoutine,
  seedDefaultRoutines,
} from "@/lib/routines";

export async function GET() {
  await seedDefaultRoutines();
  const routines = await listRoutines();
  return NextResponse.json({ routines });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = createRoutineSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid routine" }, { status: 400 });
  }
  const routine = await createRoutine(parsed.data);
  return NextResponse.json({ routine }, { status: 201 });
}
