import { NextRequest, NextResponse } from "next/server";
import { getAllMoodTrend } from "@/lib/habits";

export async function GET(request: NextRequest) {
  try {
    const daysParam = request.nextUrl.searchParams.get("days");
    const days = daysParam ? parseInt(daysParam, 10) : 30;

    const points = await getAllMoodTrend(days);
    return NextResponse.json({ points });
  } catch (error) {
    console.error("Mood trend error:", error);
    return NextResponse.json(
      { error: "Failed to get mood trends" },
      { status: 500 },
    );
  }
}
