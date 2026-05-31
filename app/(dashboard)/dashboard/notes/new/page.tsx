import { FileText } from "lucide-react";
import MarkdownEditor from "@/components/editor/markdown-editor";

export default function NewNotePage() {
  return (
    <div className="max-w-4xl mx-auto space-y-2">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
        <FileText className="w-4 h-4" />
        <span>New Note</span>
      </div>
      <MarkdownEditor />
    </div>
  );
}
