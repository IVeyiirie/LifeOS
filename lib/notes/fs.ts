import {
  access,
  mkdir,
  readdir,
  readFile,
  stat,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

import { noteSlugSchema } from "./schemas";

export type NoteFileSummary = {
  slug: string;
  title: string;
  updatedAt: string;
};

export type NoteFile = NoteFileSummary & {
  content: string;
};

function getNotesRoot(): string {
  return process.env.NOTES_PATH ?? path.join(process.cwd(), "data", "notes");
}

function notePath(slug: string): string {
  return path.join(getNotesRoot(), `${slug}.md`);
}

function parseTitleFromMarkdown(content: string, slug: string): string {
  const heading = content.match(/^#\s+(.+)$/m);
  if (heading?.[1]) return heading[1].trim();
  return slug.replace(/-/g, " ");
}

async function ensureNotesDir(): Promise<string> {
  const root = getNotesRoot();
  await mkdir(root, { recursive: true });
  return root;
}

export async function checkNotesFilesystem(): Promise<{
  ok: boolean;
  path: string;
  message?: string;
}> {
  const root = getNotesRoot();
  try {
    await ensureNotesDir();
    const probe = path.join(root, ".health-probe");
    await writeFile(probe, "ok", "utf8");
    await access(probe);
    return { ok: true, path: root };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Notes filesystem unavailable";
    return { ok: false, path: root, message };
  }
}

export async function listNoteFiles(): Promise<NoteFileSummary[]> {
  const root = await ensureNotesDir();
  const entries = await readdir(root, { withFileTypes: true });
  const notes: NoteFileSummary[] = [];

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const slug = entry.name.replace(/\.md$/, "");
    const parsed = noteSlugSchema.safeParse(slug);
    if (!parsed.success) continue;
    const file = notePath(slug);
    const content = await readFile(file, "utf8");
    const fileStat = await stat(file);
    notes.push({
      slug,
      title: parseTitleFromMarkdown(content, slug),
      updatedAt: fileStat.mtime.toISOString(),
    });
  }

  return notes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function readNoteFile(slug: string): Promise<NoteFile | null> {
  const parsed = noteSlugSchema.safeParse(slug);
  if (!parsed.success) return null;

  try {
    const file = notePath(slug);
    const content = await readFile(file, "utf8");
    const fileStat = await stat(file);
    return {
      slug,
      title: parseTitleFromMarkdown(content, slug),
      content,
      updatedAt: fileStat.mtime.toISOString(),
    };
  } catch {
    return null;
  }
}

export async function writeNoteFile(
  slug: string,
  content: string,
): Promise<NoteFile> {
  const parsed = noteSlugSchema.safeParse(slug);
  if (!parsed.success) {
    throw new Error("Invalid note slug");
  }
  await ensureNotesDir();
  const file = notePath(slug);
  await writeFile(file, content, "utf8");
  const fileStat = await stat(file);
  return {
    slug,
    title: parseTitleFromMarkdown(content, slug),
    content,
    updatedAt: fileStat.mtime.toISOString(),
  };
}

export function getNotesRootPath(): string {
  return getNotesRoot();
}
