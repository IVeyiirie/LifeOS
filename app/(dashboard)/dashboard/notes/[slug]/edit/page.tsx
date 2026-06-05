import { notFound } from "next/navigation";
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
    <div className="max-w-5xl mx-auto space-y-6">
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
