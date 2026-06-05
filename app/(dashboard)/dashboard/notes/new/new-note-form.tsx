"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutTemplate, ChevronDown } from "lucide-react";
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
  const [showTemplates, setShowTemplates] = useState(true);

  const selectedTemplate = templates.find((t) => t.id === selectedTemplateId);

  const initialContent = useMemo(
    () => getFilledTemplate(selectedTemplateId, titleParam ?? ""),
    [selectedTemplateId, titleParam],
  );

  const mountKeyRef = useRef(0);
  const [editorKey, setEditorKey] = useState(() => `editor-0`);

  const handleTemplateSelect = useCallback((id: string) => {
    setSelectedTemplateId(id);
    mountKeyRef.current += 1;
    setEditorKey(`editor-${mountKeyRef.current}`);
  }, []);

  return (
    <div className="space-y-5 animate-fade-in max-w-5xl mx-auto">
      <div className="glass-panel rounded-2xl p-4 sm:p-5">
        <button
          type="button"
          onClick={() => setShowTemplates((v) => !v)}
          className="flex w-full items-center justify-between gap-3 text-left group"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <LayoutTemplate className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold">Start from a template</p>
              <p className="text-xs text-muted-foreground">
                {selectedTemplate
                  ? `${selectedTemplate.icon} ${selectedTemplate.name} selected`
                  : "Pick a structure for your note"}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-muted-foreground transition-transform ${showTemplates ? "rotate-180" : ""}`}
          />
        </button>

        <AnimatePresence>
          {showTemplates && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden"
            >
              <div className="pt-4 mt-4 border-t border-border/40">
                <TemplatePicker
                  templates={templates}
                  selectedId={selectedTemplateId}
                  onSelect={handleTemplateSelect}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <MarkdownEditor
        key={editorKey}
        initialTitle={titleParam ?? ""}
        initialContent={initialContent}
        mode="create"
      />
    </div>
  );
}
