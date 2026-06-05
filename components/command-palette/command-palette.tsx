"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { todayLocalDateKey } from "@/lib/dates/local";
import {
  Search,
  FileText,
  BookMarked,
  MessageSquare,
  Inbox,
} from "lucide-react";
import {
  primaryPaletteItems,
  secondaryPaletteItems,
} from "@/lib/navigation/config";

interface Command {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void | Promise<void>;
  group: string;
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [capturing, setCapturing] = useState(false);
  const router = useRouter();

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);

  const go = useCallback(
    (path: string) => {
      close();
      router.push(path);
    },
    [router, close],
  );

  const captureToInbox = useCallback(
    async (textOverride?: string) => {
      const text = (textOverride ?? query).trim();
      if (!text || capturing) return;
      setCapturing(true);
      try {
        const res = await fetch("/api/inbox", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { item?: { id: string; text: string } };
        window.dispatchEvent(
          new CustomEvent("inbox-updated", { detail: { item: data.item } }),
        );
        close();
        router.refresh();
        router.push("/dashboard/inbox");
      } finally {
        setCapturing(false);
      }
    },
    [query, capturing, close, router],
  );

  const pageCommands = useMemo<Command[]>(() => {
    const primary = primaryPaletteItems().map((item) => ({
      id: item.id,
      label: item.label,
      icon: item.icon,
      action: () => go(item.href),
      group: "Pages",
    }));
    const secondary = secondaryPaletteItems().map((item) => ({
      id: item.id,
      label: item.label,
      icon: item.icon,
      action: () => go(item.href),
      group: "More",
    }));
    return [...primary, ...secondary];
  }, [go]);

  const quickCommands = useMemo<Command[]>(
    () => [
      {
        id: "new-note",
        label: "New note",
        icon: FileText,
        action: () => go("/dashboard/notes/new"),
        group: "Quick capture",
      },
      {
        id: "new-journal",
        label: "Today's journal",
        icon: BookMarked,
        action: () => {
          const today = todayLocalDateKey();
          go(`/dashboard/notes/new?template=daily-journal&title=Journal ${today}`);
        },
        group: "Quick capture",
      },
      {
        id: "search",
        label: "Search vault",
        icon: Search,
        action: () => go("/dashboard/search"),
        group: "Quick capture",
      },
    ],
    [go],
  );

  const commands = useMemo(
    () => [...pageCommands, ...quickCommands],
    [pageCommands, quickCommands],
  );

  const trimmed = query.trim();
  const filtered = commands.filter((c) =>
    c.label.toLowerCase().includes(query.toLowerCase()),
  );

  const captureCommands: Command[] =
    trimmed.length >= 2
      ? [
          {
            id: "ask-agent",
            label: `Ask assistant: "${trimmed.length > 36 ? trimmed.slice(0, 36) + "…" : trimmed}"`,
            icon: MessageSquare,
            action: () => {
              close();
              router.push(
                `/dashboard/ai/chat?prompt=${encodeURIComponent(trimmed)}`,
              );
            },
            group: "Assistant",
          },
          {
            id: "capture-inbox",
            label: `Capture to inbox: "${trimmed.length > 40 ? trimmed.slice(0, 40) + "…" : trimmed}"`,
            icon: Inbox,
            action: () => captureToInbox(trimmed),
            group: "Capture",
          },
        ]
      : [];

  const allFiltered = [...captureCommands, ...filtered];
  const groups = [...new Set(allFiltered.map((c) => c.group))];

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") close();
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
  }, [close]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4"
      onClick={close}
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
            onKeyDown={(e) => {
              if (e.key === "Enter" && trimmed.length >= 2) {
                if (captureCommands.length > 0) {
                  e.preventDefault();
                  captureToInbox(trimmed);
                } else if (filtered.length === 1) {
                  e.preventDefault();
                  filtered[0]!.action();
                }
              }
            }}
            placeholder="Search pages, capture text, or ask the assistant..."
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
              {allFiltered
                .filter((c) => c.group === group)
                .map((cmd) => (
                  <button
                    key={cmd.id}
                    onClick={() => void cmd.action()}
                    disabled={capturing && cmd.id === "capture-inbox"}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm hover:bg-[var(--sidebar-accent)] transition-colors text-left disabled:opacity-50"
                  >
                    <cmd.icon className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="truncate">{cmd.label}</span>
                  </button>
                ))}
            </div>
          ))}
          {allFiltered.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              Type 2+ characters to capture, or search pages
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
