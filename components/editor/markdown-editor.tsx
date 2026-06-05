"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { EditorView, basicSetup } from "codemirror";
import { EditorState, Compartment } from "@codemirror/state";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { oneDark } from "@codemirror/theme-one-dark";
import { autocompletion, CompletionContext, type CompletionResult } from "@codemirror/autocomplete";
import {
  Loader2,
  Save,
  Eye,
  Edit3,
  ArrowLeft,
  Bold,
  Italic,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Link,
  CheckCircle2,
  AlertCircle,
  CloudOff,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import MarkdownRenderer from "./markdown-renderer";
import { SyncStatusToast } from "./sync-status-toast";
import {
  saveNoteOnline,
  type NoteSaveResult,
  type NoteSaveSyncStep,
} from "@/lib/offline/note-drafts";

interface MarkdownEditorProps {
  initialTitle?: string;
  initialContent?: string;
  slug?: string;
  mode?: "create" | "edit";
}

type SaveStatus = "idle" | "saving" | "saved" | "error" | "offline";

// ─── Wikilink autocomplete source factory ────────────────────────────
function wikilinkAutocompleteSource(
  notes: { slug: string; title: string }[],
) {
  return autocompletion({
    override: [
      (context: CompletionContext): CompletionResult | null => {
        const word = context.matchBefore(/\[\[[^\]\[]*/);
        if (!word) return null;
        if (word.from === word.to && !context.explicit) return null;
        if (!word.text.startsWith("[[")) return null;

        const query = word.text.slice(2).toLowerCase().trim();

        const options = notes
          .filter((n) => {
            if (!query) return true;
            return (
              n.slug.toLowerCase().includes(query) ||
              n.title.toLowerCase().includes(query)
            );
          })
          .slice(0, 20)
          .map((n) => ({
            label: n.title,
            detail: n.slug,
            apply: `[[${n.slug}]]`,
            type: "keyword" as const,
          }));

        return {
          from: word.from,
          to: word.to,
          options,
        };
      },
    ],
    closeOnBlur: true,
    icons: false,
  });
}

// ─── Toolbar helpers ─────────────────────────────────────────────────

type MarkdownAction =
  | "bold"
  | "italic"
  | "h1"
  | "h2"
  | "h3"
  | "bullet-list"
  | "ordered-list"
  | "wikilink";

function performAction(view: EditorView, action: MarkdownAction) {
  const selection = view.state.selection.main;
  const selectedText = view.state.sliceDoc(selection.from, selection.to);
  const dispatch = (insert: string, cursorOffset?: number) => {
    const offset = cursorOffset ?? insert.length;
    view.dispatch({
      changes: { from: selection.from, to: selection.to, insert },
      selection: {
        anchor: selection.from + offset,
      },
      scrollIntoView: true,
    });
    view.focus();
  };

  switch (action) {
    case "bold":
      dispatch(`**${selectedText || "bold"}**`, selectedText ? selectedText.length + 4 : 2);
      break;
    case "italic":
      dispatch(`*${selectedText || "italic"}*`, selectedText ? selectedText.length + 2 : 1);
      break;
    case "h1": {
      const line = view.state.doc.lineAt(selection.from);
      const prefix = line.text.startsWith("# ") ? "" : "# ";
      dispatch(prefix, prefix.length);
      break;
    }
    case "h2": {
      const line = view.state.doc.lineAt(selection.from);
      const prefix = line.text.startsWith("## ") ? "" : "## ";
      dispatch(prefix, prefix.length);
      break;
    }
    case "h3": {
      const line = view.state.doc.lineAt(selection.from);
      const prefix = line.text.startsWith("### ") ? "" : "### ";
      dispatch(prefix, prefix.length);
      break;
    }
    case "bullet-list": {
      const line = view.state.doc.lineAt(selection.from);
      const prefix = line.text.trimStart().startsWith("- ") ? "" : "- ";
      dispatch(prefix, prefix.length);
      break;
    }
    case "ordered-list": {
      const line = view.state.doc.lineAt(selection.from);
      const prefix = line.text.trimStart().match(/^\d+\.\s/) ? "" : "1. ";
      dispatch(prefix, prefix.length);
      break;
    }
    case "wikilink": {
      dispatch("[[", 2);
      break;
    }
  }
}

// ─── Component ───────────────────────────────────────────────────────

export default function MarkdownEditor({
  initialTitle = "",
  initialContent = "",
  slug,
  mode = "create",
}: MarkdownEditorProps) {
  const router = useRouter();
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const [title, setTitle] = useState(initialTitle);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Auto-save state
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [isDirty, setIsDirty] = useState(false);
  const [lastSync, setLastSync] = useState<NoteSaveSyncStep[] | null>(null);
  const [showSyncToast, setShowSyncToast] = useState(false);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noteSlugRef = useRef<string | undefined>(slug);
  const hasCreatedRef = useRef(mode === "edit");

  // Wikilink autocomplete data
  const [availableNotes, setAvailableNotes] = useState<
    { slug: string; title: string }[]
  >([]);

  // Fetch available notes for autocomplete
  useEffect(() => {
    fetch("/api/notes/autocomplete")
      .then((res) => res.json())
      .then((data) => setAvailableNotes(data.notes || []))
      .catch(() => {
        /* silent — autocomplete just won't show */
      });
  }, []);

  const getContent = useCallback(() => {
    return viewRef.current?.state.doc.toString() ?? "";
  }, []);

  // ── Auto-save with debounce ──────────────────────────────────────

  const applySaveResult = useCallback((result: NoteSaveResult) => {
    if (result.ok) {
      if (result.note.slug && !noteSlugRef.current) {
        noteSlugRef.current = result.note.slug;
        hasCreatedRef.current = true;
      }
      setSaveStatus("saved");
      setIsDirty(false);
      if (result.sync?.length) {
        setLastSync(result.sync);
        setShowSyncToast(true);
      }
      return true;
    }
    if (result.queued) {
      setSaveStatus("offline");
      setIsDirty(false);
      window.dispatchEvent(new Event("note-draft-queued"));
      return false;
    }
    setSaveStatus("error");
    return false;
  }, []);

  const performAutoSave = useCallback(async () => {
    const content = getContent();
    if (!title.trim()) return;

    setSaveStatus("saving");

    const currentSlug = noteSlugRef.current;
    const isEdit = hasCreatedRef.current && (mode === "edit" || Boolean(currentSlug));

    const result = await saveNoteOnline({
      slug: currentSlug,
      title,
      content,
      isEdit,
    });

    applySaveResult(result);
  }, [title, mode, getContent, applySaveResult]);

  const triggerAutoSave = useCallback(() => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = setTimeout(() => {
      performAutoSave();
    }, 2000);
  }, [performAutoSave]);

  // ── beforeunload guard ───────────────────────────────────────────

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  // Cleanup auto-save timer on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  // ── CodeMirror extensions factory ─────────────────────────────────

  const wikilinkCompartment = useRef(new Compartment());
  const themeCompartment = useRef(new Compartment());

  const buildExtensions = useCallback(() => {
    return [
      basicSetup,
      markdown({ base: markdownLanguage }),
      themeCompartment.current.of(oneDark),
      wikilinkCompartment.current.of(
        wikilinkAutocompleteSource(availableNotes),
      ),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          setSaved(false);
          setIsDirty(true);
          triggerAutoSave();
        }
      }),
    ];
  }, [availableNotes, triggerAutoSave]);

  // Sync initial content changes for edit mode
  useEffect(() => {
    setTitle(initialTitle);
    noteSlugRef.current = slug;
  }, [initialTitle, slug]);

  // Initialize CodeMirror
  useEffect(() => {
    if (!editorRef.current || viewRef.current) return;

    const startState = EditorState.create({
      doc: initialContent,
      extensions: buildExtensions(),
    });

    const view = new EditorView({
      state: startState,
      parent: editorRef.current,
    });

    viewRef.current = view;

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      view.destroy();
      viewRef.current = null;
    };
    // Only run on mount — extensions are rebuilt when availableNotes changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reconfigure wikilink autocomplete when notes list updates
  useEffect(() => {
    if (viewRef.current) {
      const effect = wikilinkAutocompleteSource(availableNotes);
      wikilinkCompartment.current.reconfigure(effect);
    }
  }, [availableNotes]);

  // ── Toolbar action handler ───────────────────────────────────────

  const handleToolbarAction = useCallback((action: MarkdownAction) => {
    const view = viewRef.current;
    if (!view) return;
    performAction(view, action);
  }, []);

  // ── Manual save ──────────────────────────────────────────────────

  const handleSave = useCallback(async () => {
    const content = getContent();
    if (!title.trim()) return;

    setSaving(true);
    setSaved(false);

    const currentSlug = noteSlugRef.current;
    const isEdit = mode === "edit" && Boolean(currentSlug);

    const result = await saveNoteOnline({
      slug: currentSlug,
      title,
      content,
      isEdit,
    });

    if (applySaveResult(result) && result.ok) {
      const resolvedSlug = result.note.slug || slug;
      setSaved(true);
      setTimeout(() => {
        router.push(`/dashboard/notes/${resolvedSlug}`);
        router.refresh();
      }, 600);
    }

    setSaving(false);
  }, [title, mode, slug, getContent, router, applySaveResult]);

  // ── Save status indicator helpers ─────────────────────────────────

  const statusIcon = () => {
    switch (saveStatus) {
      case "saving":
        return <Loader2 className="w-3 h-3 animate-spin" />;
      case "saved":
        return <CheckCircle2 className="w-3 h-3" />;
      case "error":
        return <AlertCircle className="w-3 h-3" />;
      case "offline":
        return <CloudOff className="w-3 h-3" />;
      default:
        return isDirty ? <AlertCircle className="w-3 h-3 opacity-50" /> : null;
    }
  };

  const statusText = () => {
    switch (saveStatus) {
      case "saving":
        return "Saving...";
      case "saved":
        return "Saved";
      case "error":
        return "Save failed";
      case "offline":
        return "Saved offline";
      default:
        return isDirty ? "Unsaved" : "";
    }
  };

  const statusColor = () => {
    switch (saveStatus) {
      case "saving":
        return "text-amber-400";
      case "saved":
        return "text-emerald-400";
      case "error":
        return "text-red-400";
      case "offline":
        return "text-amber-400";
      default:
        return isDirty ? "text-muted-foreground" : "text-transparent";
    }
  };

  // ── Render ───────────────────────────────────────────────────────

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Title bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.back()}
            className="p-2 rounded-lg hover:bg-muted/60 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          </button>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setIsDirty(true);
              setSaved(false);
              triggerAutoSave();
            }}
            placeholder="Note title..."
            className="bg-transparent border-none outline-none text-lg font-semibold placeholder:text-muted-foreground/40 flex-1 min-w-[200px]"
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Auto-save status indicator */}
          <AnimatePresence mode="wait">
            {(saveStatus !== "idle" || isDirty) && (
              <motion.span
                key={saveStatus + String(isDirty)}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className={`flex items-center gap-1 text-xs font-medium ${statusColor()}`}
              >
                {statusIcon()}
                {statusText()}
              </motion.span>
            )}
          </AnimatePresence>

          <button
            onClick={() => setPreview(!preview)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              preview
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
            }`}
          >
            {preview ? (
              <>
                <Edit3 className="w-4 h-4" />
                Edit
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                Preview
              </>
            )}
          </button>

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleSave}
            disabled={saving || !title.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : saved ? (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-4 h-4 flex items-center justify-center"
              >
                ✓
              </motion.span>
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? "Saving..." : saved ? "Saved!" : "Save"}
          </motion.button>
        </div>
      </div>

      {/* Rich toolbar */}
      <div className="flex items-center gap-1 flex-wrap rounded-xl border border-border/50 bg-card/50 px-2 py-1.5">
        <ToolbarButton icon={<Bold className="w-4 h-4" />} label="Bold" action="bold" onClick={handleToolbarAction} />
        <ToolbarButton icon={<Italic className="w-4 h-4" />} label="Italic" action="italic" onClick={handleToolbarAction} />
        <div className="w-px h-5 bg-border/50 mx-1" />
        <ToolbarButton icon={<Heading1 className="w-4 h-4" />} label="Heading 1" action="h1" onClick={handleToolbarAction} />
        <ToolbarButton icon={<Heading2 className="w-4 h-4" />} label="Heading 2" action="h2" onClick={handleToolbarAction} />
        <ToolbarButton icon={<Heading3 className="w-4 h-4" />} label="Heading 3" action="h3" onClick={handleToolbarAction} />
        <div className="w-px h-5 bg-border/50 mx-1" />
        <ToolbarButton icon={<List className="w-4 h-4" />} label="Bullet list" action="bullet-list" onClick={handleToolbarAction} />
        <ToolbarButton icon={<ListOrdered className="w-4 h-4" />} label="Numbered list" action="ordered-list" onClick={handleToolbarAction} />
        <div className="w-px h-5 bg-border/50 mx-1" />
        <ToolbarButton
          icon={<Link className="w-4 h-4" />}
          label="Insert wikilink"
          action="wikilink"
          onClick={handleToolbarAction}
          highlight
        />
      </div>

      {/* Editor / Preview */}
      {preview ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="min-h-[60vh] p-6 rounded-xl border border-border/50 bg-card/50"
        >
          <MarkdownRenderer content={getContent()} />
        </motion.div>
      ) : (
        <div className="relative min-h-[60vh] rounded-xl border border-border/50 overflow-hidden">
          <div ref={editorRef} className="h-full min-h-[60vh]" />
        </div>
      )}

      <SyncStatusToast sync={lastSync} visible={showSyncToast} />
    </div>
  );
}

// ─── Toolbar button sub-component ────────────────────────────────────

function ToolbarButton({
  icon,
  label,
  action,
  onClick,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  action: MarkdownAction;
  onClick: (action: MarkdownAction) => void;
  highlight?: boolean;
}) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={`${highlight ? "text-primary" : ""}`}
      onClick={() => onClick(action)}
      aria-label={label}
      title={label}
    >
      {icon}
    </Button>
  );
}
