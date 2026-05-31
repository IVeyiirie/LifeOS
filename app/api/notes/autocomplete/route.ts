import { NextResponse } from "next/server";
import { listNoteFiles } from "@/lib/notes";

export async function GET() {
  try {
    const notes = await listNoteFiles();
    const summaries = notes.map((n) => ({
      slug: n.slug,
      title: n.title,
    }));
    return NextResponse.json({ notes: summaries });
  } catch (error) {
    console.error("Autocomplete API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch notes for autocomplete" },
      { status: 500 },
    );
  }
}
