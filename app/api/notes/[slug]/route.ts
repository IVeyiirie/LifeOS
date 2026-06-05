import { NextResponse } from "next/server";

import { resolveLearningMode } from "@/lib/api/learning-mode";
import { resolveAutoSync } from "@/lib/api/auto-sync";
import {
  noteSlugSchema,
  readNoteFile,
  syncNoteStores,
  updateNoteSchema,
  writeNoteFile,
} from "@/lib/notes";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

function formatNoteMarkdown(title: string, content: string): string {
  const body = content.trim();
  if (body.startsWith("# ")) return body;
  return `# ${title}\n\n${body}`;
}

export async function GET(_request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const parsedSlug = noteSlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  const note = await readNoteFile(parsedSlug.data);
  if (!note) {
    return NextResponse.json({ error: "Note not found" }, { status: 404 });
  }

  return NextResponse.json({ note });
}

export async function PUT(request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const parsedSlug = noteSlugSchema.safeParse(slug);
  if (!parsedSlug.success) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  const existing = await readNoteFile(parsedSlug.data);
  if (!existing) {
    return NextResponse.json({ error: "Note not found" }, { status: 404 });
  }

  const json: unknown = await request.json().catch(() => null);
  const parsed = updateNoteSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const title = parsed.data.title ?? existing.title;
  const content = parsed.data.content ?? existing.content;
  const markdown = formatNoteMarkdown(title, content);
  const note = await writeNoteFile(parsedSlug.data, markdown);
  const learningMode = await resolveLearningMode(request);
  const autoSync = resolveAutoSync();
  const sync = await syncNoteStores({
    slug: note.slug,
    title: note.title,
    content: note.content,
    learningMode,
    autoSync,
  });

  return NextResponse.json({ note, sync });
}
