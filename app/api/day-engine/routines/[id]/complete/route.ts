import { NextRequest, NextResponse } from "next/server";
import { markRoutineComplete } from "@/lib/day-engine";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const progress = markRoutineComplete(id);
  return NextResponse.json({ progress });
}
