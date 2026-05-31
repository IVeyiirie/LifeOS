import { NextRequest, NextResponse } from "next/server";
import { generateFlashcardsFromNote } from "@/lib/ai/tutor";

type RouteParams = { params: Promise<{ slug: string }> };

export async function POST(_request: NextRequest, { params }: RouteParams) {
  const { slug } = await params;

  try {
    const cards = await generateFlashcardsFromNote(slug);
    return NextResponse.json({ cards });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: message },
      { status: 500 },
    );
  }
}
