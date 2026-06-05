"use client";

import { useState } from "react";
import Link from "next/link";
import { ListChecks, Bot, GraduationCap, Loader2 } from "lucide-react";
import { parseChecklists } from "@/lib/notes/checklists";

interface NoteActionsPanelProps {
  slug: string;
  title: string;
  content: string;
}

export default function NoteActionsPanel({ slug, title, content }: NoteActionsPanelProps) {
  const checklists = parseChecklists(content);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ created: number; skipped: number } | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiReply, setAiReply] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  async function syncTasks() {
    setSyncing(true);
    const res = await fetch(`/api/notes/${slug}/sync-tasks`, { method: "POST" });
    const data = await res.json();
    setSyncResult(data);
    setSyncing(false);
  }

  async function askAi(e: React.FormEvent) {
    e.preventDefault();
    if (!aiInput.trim() || aiLoading) return;
    setAiLoading(true);
    setAiReply("");

    const message = `Context: Note "${title}" (${slug})\n\n${content.slice(0, 2000)}\n\n---\n\nQuestion: ${aiInput}`;

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let reply = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          for (const line of buffer.split("\n")) {
            if (!line.startsWith("data: ")) continue;
            const data = line.slice(6);
            if (data === "[DONE]") break;
            try {
              const parsed = JSON.parse(data) as { token?: string };
              if (parsed.token) {
                reply += parsed.token;
                setAiReply(reply);
              }
            } catch {
              continue;
            }
          }
          buffer = "";
        }
      }
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {checklists.length > 0 && (
        <div className="glass-panel p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-primary" />
              Checklists ({checklists.filter((c) => !c.completed).length} open)
            </h3>
            <button
              onClick={syncTasks}
              disabled={syncing}
              className="text-xs px-2.5 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 disabled:opacity-50"
            >
              {syncing ? "Syncing..." : "Sync to tasks"}
            </button>
          </div>
          <ul className="space-y-1.5">
            {checklists.slice(0, 8).map((item, i) => (
              <li
                key={i}
                className={`text-sm flex items-center gap-2 ${item.completed ? "line-through text-muted-foreground" : ""}`}
              >
                <span>{item.completed ? "✓" : "○"}</span>
                {item.text}
              </li>
            ))}
          </ul>
          {syncResult && (
            <p className="text-xs text-muted-foreground mt-2">
              Created {syncResult.created} task{syncResult.created !== 1 ? "s" : ""}
              {syncResult.skipped > 0 && `, skipped ${syncResult.skipped} duplicate${syncResult.skipped !== 1 ? "s" : ""}`}
            </p>
          )}
        </div>
      )}

      <div className="glass-panel p-4">
        <button
          onClick={() => setAiOpen(!aiOpen)}
          className="w-full flex items-center justify-between text-sm font-semibold"
        >
          <span className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-primary" />
            Ask about this note
          </span>
          <span className="text-muted-foreground text-xs">{aiOpen ? "Hide" : "Show"}</span>
        </button>

        {aiOpen && (
          <div className="mt-4 space-y-3">
            <form onSubmit={askAi} className="flex gap-2">
              <input
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Summarize, expand, or ask a question..."
                className="flex-1 px-3 py-2 rounded-lg border border-border/50 bg-background/50 text-sm"
              />
              <button
                type="submit"
                disabled={aiLoading}
                className="px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm disabled:opacity-50"
              >
                {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Ask"}
              </button>
            </form>
            {aiReply && (
              <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap p-3 rounded-lg bg-muted/30">
                {aiReply}
              </div>
            )}
            <Link
              href={`/dashboard/ai/tutor`}
              className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Open full tutor session
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
