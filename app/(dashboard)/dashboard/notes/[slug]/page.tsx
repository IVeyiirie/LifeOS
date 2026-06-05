import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Edit3, Calendar, FileText, Link2 } from "lucide-react";
import { readNoteFile } from "@/lib/notes/fs";
import { getBacklinks } from "@/lib/notes/backlinks";
import MarkdownRenderer from "@/components/editor/markdown-renderer";
import NoteActionsPanel from "@/components/notes/note-actions-panel";

export default async function NotePage({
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
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/notes"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to notes
        </Link>
        <Link
          href={`/dashboard/notes/${slug}/edit`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
        >
          <Edit3 className="w-4 h-4" />
          Edit
        </Link>
      </div>

      {/* Title */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{note.title}</h1>
        <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
          {note.updatedAt && (
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Updated {new Date(note.updatedAt).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-border/40" />

      {/* Content + side panel */}
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <MarkdownRenderer content={note.content} />
          <BacklinksSection slug={slug} />
        </div>
        <aside className="lg:col-span-1">
          <NoteActionsPanel slug={slug} title={note.title} content={note.content} />
        </aside>
      </div>
    </div>
  );
}

async function BacklinksSection({ slug }: { slug: string }) {
  const backlinks = await getBacklinks(slug);

  if (backlinks.length === 0) return null;

  return (
    <div className="mt-10 pt-6 border-t border-border/40">
      <div className="flex items-center gap-2 mb-4">
        <Link2 className="w-4 h-4 text-muted-foreground" />
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          Linked from {backlinks.length} note{backlinks.length !== 1 ? "s" : ""}
        </h2>
      </div>
      <div className="grid gap-2">
        {backlinks.map((bl) => (
          <Link
            key={bl.slug}
            href={`/dashboard/notes/${bl.slug}`}
            className="group flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors"
          >
            <div className="w-2 h-2 rounded-full bg-primary/40 mt-1.5 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium group-hover:text-primary transition-colors">
                {bl.title}
              </p>
              {bl.snippet && (
                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                  {bl.snippet}
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
