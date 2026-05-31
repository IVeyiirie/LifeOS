"use client";

import { useState, useRef } from "react";
import { ArrowLeft, Download, Upload, FileDown, FileUp, Check, Loader2, AlertCircle } from "lucide-react";
import Link from "next/link";

export default function IOPage() {
  const [exporting, setExporting] = useState(false);
  const [exportDone, setExportDone] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    imported: number;
    skipped: number;
    errors: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleExport() {
    setExporting(true);
    try {
      const res = await fetch("/api/io/export?format=markdown");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `life-os-export-${new Date().toISOString().split("T")[0]}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportDone(true);
      setTimeout(() => setExportDone(false), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setExporting(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportResult(null);

    try {
      const text = await file.text();

      // Parse markdown file into notes (split by `---` separator or H1 headings)
      const notes = parseMarkdownFile(text, file.name);

      const res = await fetch("/api/io/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? `HTTP ${res.status}`);
      }

      const result = await res.json();
      setImportResult({
        imported: result.imported ?? 0,
        skipped: result.skipped ?? 0,
        errors: result.errors ?? [],
      });
    } catch (e) {
      setImportResult({
        imported: 0,
        skipped: 0,
        errors: [e instanceof Error ? e.message : "Import failed"],
      });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard"
          className="p-2 rounded-lg hover:bg-muted/60 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Import &amp; Export</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Move your data in and out of Life OS
          </p>
        </div>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Export */}
        <div className="rounded-xl border border-border/50 bg-card/50 p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Download className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold text-sm">Export All Notes</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Download all your notes as a single markdown file
                </p>
              </div>
            </div>
            <button
              onClick={handleExport}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:hover:scale-100"
            >
              {exporting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : exportDone ? (
                <Check className="w-4 h-4" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              {exporting ? "Exporting..." : exportDone ? "Exported!" : "Export"}
            </button>
          </div>
        </div>

        {/* Import */}
        <div className="rounded-xl border border-border/50 bg-card/50 p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-chart-2/10 flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5 text-chart-2" />
              </div>
              <div>
                <h2 className="font-semibold text-sm">Import Notes</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Upload markdown files to add notes. Supports Life OS exports and standard markdown.
                </p>
              </div>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".md,.markdown,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-chart-2/10 text-chart-2 text-sm font-medium hover:bg-chart-2/20 transition-all duration-200 disabled:opacity-50"
              >
                {importing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileUp className="w-4 h-4" />
                )}
                {importing ? "Importing..." : "Select File"}
              </button>
            </div>
          </div>

          {/* Import results */}
          {importResult && (
            <div className="mt-4 p-3 rounded-lg bg-muted/30 text-sm space-y-1">
              <p className="text-green-500">
                Imported {importResult.imported} note{importResult.imported !== 1 ? "s" : ""}
              </p>
              {importResult.skipped > 0 && (
                <p className="text-muted-foreground">
                  Skipped {importResult.skipped} empty file{importResult.skipped !== 1 ? "s" : ""}
                </p>
              )}
              {importResult.errors.length > 0 && (
                <div className="space-y-1">
                  {importResult.errors.map((err, i) => (
                    <p key={i} className="text-destructive text-xs flex items-start gap-1">
                      <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                      {err}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="rounded-xl border border-border/50 bg-muted/20 p-4">
          <p className="text-xs text-muted-foreground">
            <strong className="text-foreground">Obsidian Import:</strong> Upload markdown files from your Obsidian vault.
            Wikilinks ([[slug]]) are preserved in the content. Each H1 heading becomes a separate note title.
            Duplicate slugs get a -1, -2 suffix.
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Parse a markdown file into importable notes.
 * Splits by `---` separator or by H1 headings.
 */
function parseMarkdownFile(text: string, filename: string): Array<{ content: string; filename: string }> {
  const notes: Array<{ content: string; filename: string }> = [];

  // If it's a Life OS export (starts with # Life OS — Full Export), split by `---`
  if (text.startsWith("# Life OS \u2014 Full Export")) {
    const sections = text.split(/\n---\n/);
    for (const section of sections) {
      // Extract slug from comment
      const slugMatch = section.match(/<!-- slug:\s*(\S+)\s*-->/);
      const clean = section.replace(/<!-- slug:\s*\S+\s*-->\s*/g, "").trim();
      if (clean && clean.length > 10) {
        notes.push({
          content: clean,
          filename: slugMatch ? `${slugMatch[1]}.md` : filename,
        });
      }
    }
  } else {
    // Standard markdown: each H1 heading starts a new note
    const sections = text.split(/(?=^#\s)/m);
    for (const section of sections) {
      const trimmed = section.trim();
      if (trimmed) {
        notes.push({ content: trimmed, filename });
      }
    }
  }

  return notes;
}
