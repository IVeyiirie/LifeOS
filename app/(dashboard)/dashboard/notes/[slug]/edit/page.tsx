import { notFound } from "next/navigation";
import { Edit3, Brain } from "lucide-react";
import { readNoteFile } from "@/lib/notes/fs";
import MarkdownEditor from "@/components/editor/markdown-editor-lazy";
import GenerateFlashcardsPanel from "@/components/flashcards/generate-flashcards-panel";

export default async function EditNotePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let note;

  try {
    note = await readNoteFile(slug);
  } catch {
    notFound();
  }

  if (!note) notFound();

  return (
    <div className="max-w-4xl mx-auto space-y-2">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
        <Edit3 className="w-4 h-4" />
        <span>Editing: {note.title}</span>
      </div>
      <MarkdownEditor
        initialTitle={note.title}
        initialContent={note.content}
        slug={slug}
        mode="edit"
      />

      <GenerateFlashcardsPanel slug={slug} />
    </div>
  );
}
