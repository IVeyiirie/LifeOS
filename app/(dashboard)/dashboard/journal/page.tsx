import Link from "next/link";
import { BookMarked, Plus } from "lucide-react";
import { listNoteFiles } from "@/lib/notes/fs";

function isJournalNote(note: { slug: string; title: string }): boolean {
  const slug = note.slug.toLowerCase();
  const title = note.title.toLowerCase();
  return (
    slug.includes("journal") ||
    title.includes("journal") ||
    /^\d{4}-\d{2}-\d{2}/.test(note.title)
  );
}

export default async function JournalPage() {
  const notes = await listNoteFiles();
  const journalNotes = notes
    .filter(isJournalNote)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BookMarked className="w-5 h-5 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Journal</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Daily reflections and journal entries
          </p>
        </div>
        <Link
          href={`/dashboard/notes/new?template=daily-journal&title=Journal ${today}`}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" />
          Today&apos;s Entry
        </Link>
      </div>

      {journalNotes.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-dashed border-border/60">
          <BookMarked className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground mb-4">No journal entries yet</p>
          <Link
            href={`/dashboard/notes/new?template=daily-journal&title=Journal ${today}`}
            className="text-sm text-primary hover:underline"
          >
            Write today&apos;s journal
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {journalNotes.map((note) => (
            <Link
              key={note.slug}
              href={`/dashboard/notes/${note.slug}`}
              className="block p-4 rounded-xl border border-border/50 bg-card/50 card-hover"
            >
              <p className="font-medium">{note.title}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {new Date(note.updatedAt).toLocaleDateString(undefined, {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
