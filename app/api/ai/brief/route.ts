import { NextRequest, NextResponse } from "next/server";
import { generateDailyBrief } from "@/lib/ai/daily-brief";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const refresh = request.nextUrl.searchParams.get("refresh") === "1";

  try {
    const brief = await generateDailyBrief({ refresh });
    if (brief.disabled) {
      return NextResponse.json({
        ...brief,
        message: "Daily Brief is disabled in Settings.",
      });
    }
    return NextResponse.json(brief);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Daily brief failed: ${message}` },
      { status: 500 },
    );
  }
}
