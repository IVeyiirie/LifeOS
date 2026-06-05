import { Suspense } from "react";
import { getTemplateSummaries } from "@/lib/notes/templates";
import NewNoteForm from "./new-note-form";

export default function NewNotePage() {
  const templates = getTemplateSummaries();
  return (
    <div className="max-w-5xl mx-auto">
      <Suspense fallback={<div className="animate-pulse h-64 bg-muted/30 rounded-xl" />}>
        <NewNoteForm templates={templates} />
      </Suspense>
    </div>
  );
}
