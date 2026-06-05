"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, ChevronUp, FileText } from "lucide-react";
import { getFilledTemplate } from "@/lib/notes/templates";
import MarkdownEditor from "@/components/editor/markdown-editor-lazy";
import TemplatePicker from "@/components/notes/template-picker";

interface TemplateSummary {
  id: string;
  name: string;
  description: string;
  icon: string;
  tags?: string[];
}

interface NewNoteFormProps {
  templates: TemplateSummary[];
}

export default function NewNoteForm({ templates }: NewNoteFormProps) {
  const searchParams = useSearchParams();
  const templateParam = searchParams.get("template");
  const titleParam = searchParams.get("title");

  const [selectedTemplateId, setSelectedTemplateId] = useState(
    templateParam && templates.some((t) => t.id === templateParam)
      ? templateParam
      : "blank",
  );
  const [showTemplates, setShowTemplates] = useState(!templateParam);

  // Derive initial content from the selected template.
  // Use useMemo so we only recompute when the template id changes.
  const initialContent = useMemo(
    () => getFilledTemplate(selectedTemplateId, titleParam ?? ""),
    [selectedTemplateId, titleParam],
  );

  // Increment counter on template change to force MarkdownEditor re-mount.
  // CodeMirror only reads initialContent once on mount, so a new key is needed
  // to re-initialize with the template content.
  const mountKeyRef = useRef(0);
  const [editorKey, setEditorKey] = useState(() => `editor-0`);

  const handleTemplateSelect = useCallback((id: string) => {
    setSelectedTemplateId(id);
    mountKeyRef.current += 1;
    setEditorKey(`editor-${mountKeyRef.current}`);
  }, []);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Template picker section — collapsible */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setShowTemplates((v) => !v)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <FileText className="w-4 h-4" />
          <span className="font-medium">Template</span>
          {showTemplates ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        {showTemplates && (
          <TemplatePicker
            templates={templates}
            selectedId={selectedTemplateId}
            onSelect={handleTemplateSelect}
          />
        )}
      </div>

      {/* Divider */}
      <div className="border-b border-border/50" />

      {/* Editor — key forces re-mount on template change */}
      <MarkdownEditor
        key={editorKey}
        initialTitle={titleParam ?? ""}
        initialContent={initialContent}
        mode="create"
      />
    </div>
  );
}
