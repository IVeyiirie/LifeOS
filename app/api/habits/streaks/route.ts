import { NextResponse } from "next/server";
import { getStreaks } from "@/lib/habits";

export async function GET() {
  try {
    const streaks = await getStreaks();
    return NextResponse.json({ streaks });
  } catch (error) {
    console.error("Streaks error:", error);
    return NextResponse.json(
      { error: "Failed to get streaks" },
      { status: 500 },
    );
  }
}
