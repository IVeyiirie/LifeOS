import { getTemplateSummaries } from "@/lib/notes/templates";
import NewNoteForm from "./new-note-form";

export default function NewNotePage() {
  const templates = getTemplateSummaries();
  return (
    <div className="max-w-4xl mx-auto space-y-2">
      <NewNoteForm templates={templates} />
    </div>
  );
}
