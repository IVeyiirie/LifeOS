import { NextRequest, NextResponse } from "next/server";
import { readNoteFile } from "@/lib/notes/fs";
import { syncChecklistsToTasks } from "@/lib/notes/sync-checklists-tasks";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const note = await readNoteFile(slug);
  if (!note) {
    return NextResponse.json({ error: "Note not found" }, { status: 404 });
  }

  const result = await syncChecklistsToTasks(slug, note.content);
  return NextResponse.json(result);
}
