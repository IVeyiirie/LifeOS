"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Inbox, Loader2, FileText, CheckSquare, Target, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import GlassPanel from "@/components/layout/glass-panel";

interface InboxItem {
  id: string;
  text: string;
  capturedAt: string;
  status: "pending" | "triaged" | "dismissed";
  triagedTo?: { type: string; id: string; label?: string };
}

interface Goal {
  slug: string;
  title: string;
}

export default function InboxPanel() {
  const pathname = usePathname();
  const [items, setItems] = useState<InboxItem[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [triaging, setTriaging] = useState<string | null>(null);
  const [goalPick, setGoalPick] = useState<{ itemId: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [inboxRes, goalsRes] = await Promise.all([
        fetch("/api/inbox?status=pending", { cache: "no-store" }),
        fetch("/api/goals", { cache: "no-store" }),
      ]);
      const inboxData = await inboxRes.json();
      const goalsData = await goalsRes.json();
      setItems(inboxData.items ?? []);
      setGoals((goalsData.goals ?? []).map((g: Goal) => ({ slug: g.slug, title: g.title })));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, pathname]);

  useEffect(() => {
    function onInboxUpdated(event: Event) {
      const detail = (event as CustomEvent<{ item?: InboxItem }>).detail;
      if (detail?.item?.id) {
        setItems((prev) => {
          if (prev.some((i) => i.id === detail.item!.id)) return prev;
          return [detail.item!, ...prev];
        });
        setLoading(false);
      }
      void load();
    }
    window.addEventListener("inbox-updated", onInboxUpdated);
    return () => window.removeEventListener("inbox-updated", onInboxUpdated);
  }, [load]);

  async function triage(id: string, action: "note" | "task" | "goal" | "dismiss", goalSlug?: string) {
    setTriaging(id);
    try {
      const res = await fetch(`/api/inbox/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, goalSlug }),
      });
      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.id !== id));
        setGoalPick(null);
      }
    } finally {
      setTriaging(null);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {items.length === 0 ? (
        <button
          type="button"
          className="w-full text-left"
          onClick={() => window.dispatchEvent(new Event("open-command-palette"))}
        >
          <GlassPanel className="text-center py-16 cursor-pointer hover:bg-[var(--sidebar-accent)]/30 transition-colors">
            <Inbox className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm font-medium">Inbox zero</p>
            <p className="text-xs text-muted-foreground mt-1">
              Click here or use ⌘K → capture a thought
            </p>
          </GlassPanel>
        </button>
      ) : (
        items.map((item) => (
          <GlassPanel key={item.id} padding="sm" className="!p-4">
            <p className="text-sm leading-relaxed whitespace-pre-wrap mb-3">{item.text}</p>
            <p className="text-[10px] text-muted-foreground mb-3">
              {new Date(item.capturedAt).toLocaleString()}
            </p>

            {goalPick?.itemId === item.id ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Add as milestone to:</p>
                <div className="flex flex-wrap gap-2">
                  {goals.map((g) => (
                    <Button
                      key={g.slug}
                      size="sm"
                      variant="outline"
                      disabled={triaging === item.id}
                      onClick={() => triage(item.id, "goal", g.slug)}
                    >
                      {g.title}
                    </Button>
                  ))}
                  <Button size="sm" variant="ghost" onClick={() => setGoalPick(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={triaging === item.id}
                  onClick={() => triage(item.id, "note")}
                >
                  <FileText className="w-3.5 h-3.5" />
                  → Note
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={triaging === item.id}
                  onClick={() => triage(item.id, "task")}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  → Task
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={triaging === item.id || goals.length === 0}
                  onClick={() => setGoalPick({ itemId: item.id })}
                >
                  <Target className="w-3.5 h-3.5" />
                  → Goal
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={triaging === item.id}
                  onClick={() => triage(item.id, "dismiss")}
                >
                  <X className="w-3.5 h-3.5" />
                  Dismiss
                </Button>
              </div>
            )}
          </GlassPanel>
        ))
      )}
    </div>
  );
}
