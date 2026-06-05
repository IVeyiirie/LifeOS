import { GraduationCap } from "lucide-react";
import TutorInterface from "@/components/ai/tutor-interface";
import { listNoteFiles } from "@/lib/notes/fs";

export default async function AITutorPage() {
  const notes = await listNoteFiles();

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <GraduationCap className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">AI Tutor</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Socratic tutoring grounded in your notes
        </p>
      </div>

      {notes.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-dashed border-border/60">
          <p className="text-sm text-muted-foreground">
            Create a note first to start a tutoring session.
          </p>
        </div>
      ) : (
        <TutorInterface notes={notes.map((n) => ({ slug: n.slug, title: n.title }))} />
      )}
    </div>
  );
}
