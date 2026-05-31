import Link from "next/link";
import { FileText, ArrowRight, Calendar } from "lucide-react";
import { listNoteFiles } from "@/lib/notes/fs";

export default async function RecentNotesCard() {
  const notes = await listNoteFiles();
  const recent = notes.slice(0, 5);

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-5 card-hover">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />
          <h2 className="font-semibold">Recent Notes</h2>
        </div>
        <Link
          href="/dashboard/notes"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
        >
          View all
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {recent.length === 0 ? (
        <div className="text-center py-8">
          <FileText className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No notes yet</p>
          <Link
            href="/dashboard/notes/new"
            className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors mt-1"
          >
            Create your first note
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      ) : (
        <ul className="space-y-2">
          {recent.map((note) => (
            <li key={note.slug}>
              <Link
                href={`/dashboard/notes/${note.slug}`}
                className="group flex items-center justify-between p-2.5 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                    {note.title}
                  </span>
                </div>
                <Calendar className="w-3 h-3 text-muted-foreground/60 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
