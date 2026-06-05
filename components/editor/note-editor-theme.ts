import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

/** Glass-friendly CodeMirror theme — transparent, primary accents, soft syntax colors. */
export const noteEditorTheme = EditorView.theme(
  {
    "&": {
      backgroundColor: "transparent",
      height: "auto",
    },
    ".cm-scroller": {
      overflow: "visible",
      fontFamily: "var(--font-geist-mono, ui-monospace, monospace)",
    },
    ".cm-content": {
      padding: "1.25rem 0.75rem 2rem",
      fontSize: "15px",
      lineHeight: "1.75",
      caretColor: "var(--primary)",
    },
    ".cm-line": {
      padding: "0 0.5rem 0 0.25rem",
    },
    ".cm-gutters": {
      backgroundColor: "transparent",
      border: "none",
      color: "color-mix(in oklch, var(--muted-foreground) 70%, transparent)",
      paddingRight: "4px",
    },
    ".cm-gutterElement": {
      padding: "0 8px 0 12px",
      minWidth: "2.25rem",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "transparent",
      color: "var(--primary)",
      fontWeight: "600",
    },
    ".cm-activeLine": {
      backgroundColor: "color-mix(in oklch, var(--primary) 8%, transparent)",
      borderRadius: "6px",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "var(--primary)",
      borderLeftWidth: "2px",
    },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": {
      backgroundColor: "color-mix(in oklch, var(--primary) 22%, transparent) !important",
    },
    ".cm-panels": {
      backgroundColor: "var(--popover)",
      color: "var(--popover-foreground)",
    },
    ".cm-tooltip": {
      backgroundColor: "var(--popover)",
      border: "1px solid var(--border)",
      borderRadius: "10px",
      boxShadow: "0 8px 24px oklch(0 0 0 / 0.15)",
    },
    ".cm-tooltip-autocomplete > ul > li[aria-selected]": {
      backgroundColor: "color-mix(in oklch, var(--primary) 15%, transparent)",
      color: "var(--foreground)",
    },
  },
  { dark: true },
);

const noteHighlightStyle = HighlightStyle.define([
  { tag: t.heading1, fontWeight: "700", fontSize: "1.35em", color: "var(--foreground)" },
  { tag: t.heading2, fontWeight: "650", fontSize: "1.2em", color: "var(--foreground)" },
  { tag: t.heading3, fontWeight: "600", fontSize: "1.08em", color: "var(--foreground)" },
  { tag: t.strong, fontWeight: "700", color: "var(--foreground)" },
  { tag: t.emphasis, fontStyle: "italic", color: "color-mix(in oklch, var(--foreground) 88%, var(--primary))" },
  { tag: t.link, color: "var(--primary)", textDecoration: "underline" },
  { tag: t.url, color: "var(--info)" },
  { tag: t.monospace, color: "var(--info)" },
  { tag: t.quote, color: "var(--muted-foreground)", fontStyle: "italic" },
  { tag: t.list, color: "var(--foreground)" },
  { tag: t.meta, color: "var(--muted-foreground)" },
  { tag: t.comment, color: "var(--muted-foreground)" },
]);

export const noteEditorHighlight = syntaxHighlighting(noteHighlightStyle);
