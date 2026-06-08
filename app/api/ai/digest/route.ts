import { NextRequest, NextResponse } from "next/server";
import { generateDigest } from "@/lib/ai/digest";
import type { DigestPeriod } from "@/lib/ai/digest";
import { readSettings } from "@/lib/settings/store";

export async function GET(request: NextRequest) {
  const settings = readSettings();
  if (!settings.digestEnabled) {
    return NextResponse.json(
      { error: "AI digest is disabled in Settings.", disabled: true },
      { status: 403 },
    );
  }

  const period = (request.nextUrl.searchParams.get("period") ?? "daily") as DigestPeriod;

  if (period !== "daily" && period !== "weekly") {
    return NextResponse.json(
      { error: "Invalid period. Use 'daily' or 'weekly'." },
      { status: 400 },
    );
  }

  try {
    const digest = await generateDigest(period);
    return NextResponse.json(digest);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Digest generation failed: ${message}` },
      { status: 500 },
    );
  }
}
