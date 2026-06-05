import { NextResponse } from "next/server";
import { getInsights } from "@/lib/insights";

export async function GET() {
  try {
    const insights = await getInsights();
    return NextResponse.json(insights);
  } catch (error) {
    console.error("Insights error:", error);
    return NextResponse.json({ error: "Failed to load insights" }, { status: 500 });
  }
}
