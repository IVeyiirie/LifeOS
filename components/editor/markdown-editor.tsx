"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { basicSetup } from "codemirror";
import { EditorView, keymap } from "@codemirror/view";
import { EditorState, Compartment } from "@codemirror/state";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { autocompletion, CompletionContext, type CompletionResult } from "@codemirror/autocomplete";
import { defaultKeymap, indentWithTab } from "@codemirror/commands";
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
  Link2,
  CheckCircle2,
  AlertCircle,
  CloudOff,
  Sparkles,
  Quote,
  CheckSquare,
  Minus,
  PenLine,
  FileText,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import MarkdownRenderer from "./markdown-renderer";
import { SyncStatusToast } from "./sync-status-toast";
import { noteEditorHighlight, noteEditorTheme } from "./note-editor-theme";
import { NotesIllustration } from "@/components/illustrations/line-art";
import {
  saveNoteOnline,
  type NoteSaveResult,
  type NoteSaveSyncStep,
} from "@/lib/offline/note-drafts";
import { getNoteSummariesForAutocomplete } from "@/lib/offline/mutations";

interface MarkdownEditorProps {
  initialTitle?: string;
  initialContent?: string;
  slug?: string;
  mode?: "create" | "edit";
}

type SaveStatus = "idle" | "saving" | "saved" | "error" | "offline";
type ViewMode = "write" | "preview";

type MarkdownAction =
  | "bold"
  | "italic"
  | "h1"
  | "h2"
  | "h3"
  | "bullet-list"
  | "ordered-list"
  | "wikilink";

const SNIPPETS = [
  { id: "task", label: "Task", icon: CheckSquare, text: "- [ ] " },
  { id: "quote", label: "Quote", icon: Quote, text: "> " },
  { id: "divider", label: "Divider", icon: Minus, text: "\n---\n" },
  { id: "callout", label: "Callout", icon: Sparkles, text: "> **Note:** " },
] as const;

function wikilinkAutocompleteSource(notes: { slug: string; title: string }[]) {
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

        return { from: word.from, to: word.to, options };
      },
    ],
    closeOnBlur: true,
    icons: false,
  });
}

function performAction(view: EditorView, action: MarkdownAction) {
  const selection = view.state.selection.main;
  const selectedText = view.state.sliceDoc(selection.from, selection.to);
  const dispatch = (insert: string, cursorOffset?: number) => {
    const offset = cursorOffset ?? insert.length;
    view.dispatch({
      changes: { from: selection.from, to: selection.to, insert },
      selection: { anchor: selection.from + offset },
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
      dispatch(line.text.startsWith("# ") ? "" : "# ", line.text.startsWith("# ") ? 0 : 2);
      break;
    }
    case "h2": {
      const line = view.state.doc.lineAt(selection.from);
      dispatch(line.text.startsWith("## ") ? "" : "## ", line.text.startsWith("## ") ? 0 : 3);
      break;
    }
    case "h3": {
      const line = view.state.doc.lineAt(selection.from);
      dispatch(line.text.startsWith("### ") ? "" : "### ", line.text.startsWith("### ") ? 0 : 4);
      break;
    }
    case "bullet-list": {
      const line = view.state.doc.lineAt(selection.from);
      dispatch(line.text.trimStart().startsWith("- ") ? "" : "- ", line.text.trimStart().startsWith("- ") ? 0 : 2);
      break;
    }
    case "ordered-list": {
      const line = view.state.doc.lineAt(selection.from);
      dispatch(line.text.trimStart().match(/^\d+\.\s/) ? "" : "1. ", line.text.trimStart().match(/^\d+\.\s/) ? 0 : 3);
      break;
    }
    case "wikilink":
      dispatch("[[", 2);
      break;
  }
}

function insertSnippet(view: EditorView, text: string) {
  const pos = view.state.selection.main.from;
  view.dispatch({
    changes: { from: pos, insert: text },
    selection: { anchor: pos + text.length },
    scrollIntoView: true,
  });
  view.focus();
}

function countWords(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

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
  const [viewMode, setViewMode] = useState<ViewMode>("write");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [isDirty, setIsDirty] = useState(false);
  const [lastSync, setLastSync] = useState<NoteSaveSyncStep[] | null>(null);
  const [showSyncToast, setShowSyncToast] = useState(false);
  const [wordCount, setWordCount] = useState(() => countWords(initialContent));
  const [charCount, setCharCount] = useState(initialContent.length);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noteSlugRef = useRef<string | undefined>(slug);
  const hasCreatedRef = useRef(mode === "edit");
  const [availableNotes, setAvailableNotes] = useState<{ slug: string; title: string }[]>([]);

  useEffect(() => {
    getNoteSummariesForAutocomplete()
      .then((notes) => setAvailableNotes(notes))
      .catch(() => {});
  }, []);

  const getContent = useCallback(() => viewRef.current?.state.doc.toString() ?? "", []);

  const updateStats = useCallback((content: string) => {
    setWordCount(countWords(content));
    setCharCount(content.length);
  }, []);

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
      if (result.note?.slug) {
        noteSlugRef.current = result.note.slug;
        hasCreatedRef.current = true;
      }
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
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => performAutoSave(), 2000);
  }, [performAutoSave]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (isDirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, []);

  const wikilinkCompartment = useRef(new Compartment());

  const buildExtensions = useCallback(() => {
    return [
      basicSetup,
      noteEditorTheme,
      noteEditorHighlight,
      markdown({ base: markdownLanguage }),
      keymap.of([...defaultKeymap, indentWithTab]),
      wikilinkCompartment.current.of(wikilinkAutocompleteSource(availableNotes)),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          const content = update.state.doc.toString();
          setSaved(false);
          setIsDirty(true);
          updateStats(content);
          triggerAutoSave();
        }
      }),
    ];
  }, [availableNotes, triggerAutoSave, updateStats]);

  useEffect(() => {
    setTitle(initialTitle);
    noteSlugRef.current = slug;
  }, [initialTitle, slug]);

  useEffect(() => {
    if (!editorRef.current || viewRef.current) return;

    const view = new EditorView({
      state: EditorState.create({ doc: initialContent, extensions: buildExtensions() }),
      parent: editorRef.current,
    });
    viewRef.current = view;

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (viewRef.current) {
      wikilinkCompartment.current.reconfigure(wikilinkAutocompleteSource(availableNotes));
    }
  }, [availableNotes]);

  const handleToolbarAction = useCallback((action: MarkdownAction) => {
    const view = viewRef.current;
    if (!view) return;
    performAction(view, action);
  }, []);

  const handleSnippet = useCallback((text: string) => {
    const view = viewRef.current;
    if (!view) return;
    insertSnippet(view, text);
  }, []);

  const handleSave = useCallback(async () => {
    const content = getContent();
    if (!title.trim()) return;

    setSaving(true);
    setSaved(false);

    const currentSlug = noteSlugRef.current;
    const isEdit = mode === "edit" && Boolean(currentSlug);

    const result = await saveNoteOnline({ slug: currentSlug, title, content, isEdit });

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

  const statusMeta = useMemo(() => {
    switch (saveStatus) {
      case "saving":
        return { icon: Loader2, text: "Saving…", className: "text-amber-400", spin: true };
      case "saved":
        return { icon: CheckCircle2, text: "Saved", className: "text-emerald-400", spin: false };
      case "error":
        return { icon: AlertCircle, text: "Save failed", className: "text-red-400", spin: false };
      case "offline":
        return { icon: CloudOff, text: "Saved offline", className: "text-amber-400", spin: false };
      default:
        return isDirty
          ? { icon: PenLine, text: "Drafting", className: "text-muted-foreground", spin: false }
          : null;
    }
  }, [saveStatus, isDirty]);

  const StatusIcon = statusMeta?.icon;

  return (
    <div className="note-creator animate-fade-in">
      {/* Header card */}
      <div className="glass-panel rounded-2xl glow-md overflow-hidden mb-4">
        <div className="relative px-4 sm:px-6 pt-5 pb-4">
          <div
            className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full opacity-40 blur-3xl"
            style={{ background: "color-mix(in oklch, var(--primary) 35%, transparent)" }}
          />
          <div
            className="pointer-events-none absolute -bottom-16 -left-10 w-32 h-32 rounded-full opacity-25 blur-3xl"
            style={{ background: "color-mix(in oklch, var(--info) 40%, transparent)" }}
          />

          <div className="relative flex flex-wrap items-center gap-3 mb-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="p-2.5 rounded-xl border border-border/40 bg-card/40 hover:bg-card/70 hover:border-primary/30 transition-all"
              aria-label="Go back"
            >
              <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            </button>

            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className="hidden sm:flex w-10 h-10 rounded-xl bg-primary/10 items-center justify-center shrink-0">
                <NotesIllustration className="w-6 h-6 text-primary" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-primary/15 text-primary border border-primary/20">
                    <Sparkles className="w-3 h-3" />
                    {mode === "create" ? "New note" : "Editing"}
                  </span>
                  {statusMeta && StatusIcon && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={`inline-flex items-center gap-1 text-[11px] font-medium ${statusMeta.className}`}
                    >
                      <StatusIcon className={`w-3 h-3 ${statusMeta.spin ? "animate-spin" : ""}`} />
                      {statusMeta.text}
                    </motion.span>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5 hidden sm:block">
                  Markdown · wikilinks · auto-save
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <ViewToggle viewMode={viewMode} onChange={setViewMode} />
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={handleSave}
                disabled={saving || !title.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : saved ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">{saving ? "Saving" : saved ? "Saved" : "Save"}</span>
              </motion.button>
            </div>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setIsDirty(true);
              setSaved(false);
              triggerAutoSave();
            }}
            placeholder="Give your note a title…"
            className="note-creator-title w-full bg-transparent border-none outline-none text-2xl sm:text-3xl font-bold tracking-tight placeholder:text-muted-foreground/35 pb-2 border-b border-border/30 focus:border-primary/40 transition-colors"
          />
        </div>
      </div>

      {/* Editor shell — grows with content; page scroll only */}
      <div className="glass-panel rounded-2xl overflow-hidden flex flex-col">
        {/* Toolbar */}
        <div className="border-b border-border/40 bg-card/20 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center gap-1 px-2 py-2 overflow-x-auto scrollbar-none">
            <ToolbarGroup label="Style">
              <ToolbarBtn icon={<Bold className="w-4 h-4" />} label="Bold" onClick={() => handleToolbarAction("bold")} />
              <ToolbarBtn icon={<Italic className="w-4 h-4" />} label="Italic" onClick={() => handleToolbarAction("italic")} />
            </ToolbarGroup>
            <ToolbarGroup label="Headings">
              <ToolbarBtn icon={<Heading1 className="w-4 h-4" />} label="H1" onClick={() => handleToolbarAction("h1")} />
              <ToolbarBtn icon={<Heading2 className="w-4 h-4" />} label="H2" onClick={() => handleToolbarAction("h2")} />
              <ToolbarBtn icon={<Heading3 className="w-4 h-4" />} label="H3" onClick={() => handleToolbarAction("h3")} />
            </ToolbarGroup>
            <ToolbarGroup label="Lists">
              <ToolbarBtn icon={<List className="w-4 h-4" />} label="Bullet list" onClick={() => handleToolbarAction("bullet-list")} />
              <ToolbarBtn icon={<ListOrdered className="w-4 h-4" />} label="Numbered list" onClick={() => handleToolbarAction("ordered-list")} />
            </ToolbarGroup>
            <ToolbarBtn
              icon={<Link2 className="w-4 h-4" />}
              label="Wikilink"
              accent
              onClick={() => handleToolbarAction("wikilink")}
            />
          </div>

          <div className="flex items-center gap-1.5 px-3 pb-2.5 overflow-x-auto scrollbar-none">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground shrink-0 mr-1">
              Insert
            </span>
            {SNIPPETS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSnippet(s.text)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border border-border/40 bg-background/40 hover:bg-primary/10 hover:border-primary/30 hover:text-primary transition-all shrink-0"
              >
                <s.icon className="w-3.5 h-3.5 opacity-70" />
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content area — no inner scroll; document scrolls once */}
        <div className="relative">
          <AnimatePresence mode="wait">
            {viewMode === "preview" ? (
              <motion.div
                key="preview"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="p-6 sm:p-8 note-creator-preview"
              >
                {title.trim() && (
                  <h1 className="text-2xl font-bold mb-4 pb-3 border-b border-border/30">{title}</h1>
                )}
                <MarkdownRenderer content={getContent()} />
              </motion.div>
            ) : (
              <motion.div
                key="write"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="note-creator-cm"
              >
                <div ref={editorRef} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer stats */}
        <div className="border-t border-border/40 px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground bg-card/15">
          <span className="inline-flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            {wordCount} {wordCount === 1 ? "word" : "words"}
          </span>
          <span>{charCount} characters</span>
          {availableNotes.length > 0 && (
            <span className="hidden sm:inline">
              Type <code className="text-primary/90 bg-primary/10 px-1 rounded">[[</code> to link {availableNotes.length} notes
            </span>
          )}
        </div>
      </div>

      <SyncStatusToast sync={lastSync} visible={showSyncToast} />
    </div>
  );
}

function ViewToggle({
  viewMode,
  onChange,
}: {
  viewMode: ViewMode;
  onChange: (mode: ViewMode) => void;
}) {
  return (
    <div className="inline-flex p-0.5 rounded-xl bg-muted/40 border border-border/40">
      <button
        type="button"
        onClick={() => onChange("write")}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          viewMode === "write"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <Edit3 className="w-3.5 h-3.5" />
        Write
      </button>
      <button
        type="button"
        onClick={() => onChange("preview")}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          viewMode === "preview"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <Eye className="w-3.5 h-3.5" />
        Preview
      </button>
    </div>
  );
}

function ToolbarGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-xl bg-background/30 border border-border/30 shrink-0">
      <span className="hidden lg:inline text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/70 px-1">
        {label}
      </span>
      {children}
    </div>
  );
}

function ToolbarBtn({
  icon,
  label,
  onClick,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  accent?: boolean;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`p-2 rounded-lg transition-colors ${
        accent
          ? "text-primary bg-primary/10 hover:bg-primary/20"
          : "text-muted-foreground hover:text-foreground hover:bg-card/60"
      }`}
    >
      {icon}
    </motion.button>
  );
}
