import { NextRequest, NextResponse } from "next/server";
import { importNotes } from "@/lib/io/import";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { notes } = body;

    if (!Array.isArray(notes) || notes.length === 0) {
      return NextResponse.json({ error: "Provide an array of notes with 'content' fields" }, { status: 400 });
    }

    // Validate total size
    const totalChars = notes.reduce((s: number, n: any) => s + (n.content?.length ?? 0), 0);
    if (totalChars > 10_000_000) {
      return NextResponse.json({ error: "Total import size exceeds 10MB limit" }, { status: 413 });
    }

    const result = await importNotes(notes);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: `Import failed: ${error instanceof Error ? error.message : "Unknown error"}` },
      { status: 500 },
    );
  }
}
