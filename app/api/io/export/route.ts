import { NextRequest, NextResponse } from "next/server";
import { exportAllNotes, exportNote, buildExportManifest } from "@/lib/io/export";

export async function GET(request: NextRequest) {
  const format = request.nextUrl.searchParams.get("format") ?? "markdown";
  const slug = request.nextUrl.searchParams.get("slug");

  if (slug) {
    const note = await exportNote(slug);
    if (!note) {
      return NextResponse.json({ error: "Note not found" }, { status: 404 });
    }
    return new NextResponse(note.content, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${note.filename}"`,
      },
    });
  }

  if (format === "markdown") {
    const content = await exportAllNotes();
    return new NextResponse(content, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="life-os-export-${new Date().toISOString().split("T")[0]}.md"`,
      },
    });
  }

  // Default: return manifest with file URLs
  const manifest = await buildExportManifest();
  return NextResponse.json(manifest);
}
