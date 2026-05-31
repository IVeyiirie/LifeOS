import { NextRequest, NextResponse } from "next/server";
import { getMoodTrend } from "@/lib/habits";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const daysParam = request.nextUrl.searchParams.get("days");
    const days = daysParam ? parseInt(daysParam, 10) : 30;

    const points = await getMoodTrend(slug, days);
    return NextResponse.json({ points });
  } catch (error) {
    console.error("Habit mood trend error:", error);
    return NextResponse.json(
      { error: "Failed to get mood trend" },
      { status: 500 },
    );
  }
}
