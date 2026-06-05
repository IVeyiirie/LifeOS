"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  FileText,
  Activity,
  Target,
  CheckSquare,
  Sparkles,
  LayoutDashboard,
  BookMarked,
  MessageSquare,
  BarChart3,
  Sun,
} from "lucide-react";

interface Command {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
  group: string;
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  const go = useCallback(
    (path: string) => {
      setOpen(false);
      setQuery("");
      router.push(path);
    },
    [router],
  );

  const commands: Command[] = [
    { id: "dash", label: "Dashboard", icon: LayoutDashboard, action: () => go("/dashboard"), group: "Navigate" },
    { id: "notes", label: "Notes", icon: FileText, action: () => go("/dashboard/notes"), group: "Navigate" },
    { id: "habits", label: "Habits", icon: Activity, action: () => go("/dashboard/habits"), group: "Navigate" },
    { id: "goals", label: "Goals", icon: Target, action: () => go("/dashboard/goals"), group: "Navigate" },
    { id: "tasks", label: "Tasks", icon: CheckSquare, action: () => go("/dashboard/tasks"), group: "Navigate" },
    { id: "journal", label: "Journal", icon: BookMarked, action: () => go("/dashboard/journal"), group: "Navigate" },
    { id: "review", label: "Daily Review", icon: Sparkles, action: () => go("/dashboard/review"), group: "Navigate" },
    { id: "insights", label: "Insights", icon: BarChart3, action: () => go("/dashboard/insights"), group: "Navigate" },
    { id: "routines", label: "Routines", icon: Sun, action: () => go("/dashboard/routines"), group: "Navigate" },
    { id: "chat", label: "AI Chat", icon: MessageSquare, action: () => go("/dashboard/ai/chat"), group: "Navigate" },
    { id: "new-note", label: "New note", icon: FileText, action: () => go("/dashboard/notes/new"), group: "Quick capture" },
    {
      id: "new-journal",
      label: "Today's journal",
      icon: BookMarked,
      action: () => {
        const today = new Date().toISOString().split("T")[0];
        go(`/dashboard/notes/new?template=daily-journal&title=Journal ${today}`);
      },
      group: "Quick capture",
    },
    { id: "log-habits", label: "Log habits", icon: Activity, action: () => go("/dashboard/habits"), group: "Quick capture" },
    { id: "search", label: "Search notes", icon: Search, action: () => go("/dashboard/search"), group: "Quick capture" },
  ];

  const filtered = commands.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase()),
  );

  const groups = [...new Set(filtered.map((c) => c.group))];

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    }
    function onOpen() {
      setOpen(true);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("open-command-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("open-command-palette", onOpen);
    };
  }, []);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4"
      onClick={() => setOpen(false)}
    >
      <div className="absolute inset-0 bg-background/60 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-lg glass-panel shadow-2xl overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 border-b border-[var(--glass-border)]">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search commands..."
            className="flex-1 py-4 bg-transparent text-sm outline-none"
          />
          <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">ESC</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {groups.map((group) => (
            <div key={group}>
              <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group}
              </p>
              {filtered
                .filter((c) => c.group === group)
                .map((cmd) => (
                  <button
                    key={cmd.id}
                    onClick={cmd.action}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm hover:bg-[var(--sidebar-accent)] transition-colors text-left"
                  >
                    <cmd.icon className="w-4 h-4 text-muted-foreground" />
                    {cmd.label}
                  </button>
                ))}
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">No commands found</p>
          )}
        </div>
      </div>
    </div>
  );
}
