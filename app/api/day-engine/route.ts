import { NextResponse } from "next/server";
import { getDayOverview, runDayEngineCheck } from "@/lib/day-engine";

export async function GET() {
  const overview = await getDayOverview();
  return NextResponse.json(overview);
}

export async function POST() {
  const result = await runDayEngineCheck();
  const overview = await getDayOverview();
  return NextResponse.json({ ...result, overview });
}
