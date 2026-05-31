import Link from "next/link";
import { ArrowLeft, FileText, Plus, Calendar, ArrowRight } from "lucide-react";
import { listNoteFiles } from "@/lib/notes/fs";

export default async function NotesPage() {
  const notes = await listNoteFiles();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg hover:bg-muted/60 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Notes</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {notes.length} note{notes.length !== 1 ? "s" : ""} total
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/notes/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          New Note
        </Link>
      </div>

      {/* Notes list */}
      {notes.length === 0 ? (
        <div className="text-center py-20 rounded-xl border border-dashed border-border/60">
          <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <h2 className="text-lg font-semibold mb-1">No notes yet</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Your knowledge graph starts with a single note.
          </p>
          <Link
            href="/dashboard/notes/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            Create your first note
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {notes.map((note) => (
            <Link
              key={note.slug}
              href={`/dashboard/notes/${note.slug}`}
              className="group flex items-center justify-between p-4 rounded-xl border border-border/50 bg-card/50 card-hover"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium truncate group-hover:text-primary transition-colors">
                    {note.title}
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                    <Calendar className="w-3 h-3" />
                    {note.updatedAt
                      ? new Date(note.updatedAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "Unknown date"}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
