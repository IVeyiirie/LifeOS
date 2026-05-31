import { NextRequest, NextResponse } from "next/server";
import { getMoodCorrelations } from "@/lib/habits/correlations";

export async function GET(request: NextRequest) {
  const days = parseInt(
    request.nextUrl.searchParams.get("days") ?? "30",
    10,
  );
  const clampedDays = Math.max(7, Math.min(365, days));

  try {
    const report = await getMoodCorrelations(clampedDays);
    return NextResponse.json(report);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
