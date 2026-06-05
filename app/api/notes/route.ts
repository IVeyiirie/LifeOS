import { NextResponse } from "next/server";

import { resolveLearningMode } from "@/lib/api/learning-mode";
import { resolveAutoSync } from "@/lib/api/auto-sync";
import { getFilledTemplate } from "@/lib/notes/templates";
import {
  createNoteSchema,
  listNoteFiles,
  slugifyNoteTitle,
  syncNoteStores,
  writeNoteFile,
} from "@/lib/notes";

function formatNoteMarkdown(title: string, content: string): string {
  const body = content.trim();
  if (body.startsWith("# ")) return body;
  return `# ${title}\n\n${body}`;
}

export async function GET() {
  const notes = await listNoteFiles();
  return NextResponse.json({ notes });
}

export async function POST(request: Request) {
  const json: unknown = await request.json().catch(() => null);
  const parsed = createNoteSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const slug = parsed.data.slug ?? slugifyNoteTitle(parsed.data.title);
  if (!slug) {
    return NextResponse.json(
      { error: "Could not derive slug from title" },
      { status: 400 },
    );
  }

  // If no content provided but a templateId is, generate content from the template.
  let content = parsed.data.content;
  if (!content && parsed.data.templateId) {
    content = getFilledTemplate(parsed.data.templateId, parsed.data.title);
  }

  const markdown = formatNoteMarkdown(parsed.data.title, content);
  const note = await writeNoteFile(slug, markdown);
  const learningMode = await resolveLearningMode(request);
  const autoSync = resolveAutoSync();
  const sync = await syncNoteStores({
    slug: note.slug,
    title: note.title,
    content: note.content,
    learningMode,
    autoSync,
  });

  return NextResponse.json({ note, sync }, { status: 201 });
}
