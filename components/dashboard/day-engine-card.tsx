"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sun,
  Sparkles,
  Zap,
  Bell,
  Inbox,
  ChevronRight,
  Loader2,
} from "lucide-react";
import GlassPanel from "@/components/layout/glass-panel";
import { loadDayOverviewWithFallback } from "@/lib/offline/mutations";
import { useOffline } from "@/components/offline/offline-provider";

interface DayModuleStatus {
  label: string;
  href: string;
  status: "done" | "pending" | "suggested" | "idle";
  detail: string;
}

interface DayOverview {
  date: string;
  phase: "morning" | "day" | "evening";
  inboxPending: number;
  modules: {
    routines: DayModuleStatus;
    review: DayModuleStatus;
    automation: DayModuleStatus;
    notifications: DayModuleStatus;
  };
  suggestions: Array<{ title: string; body: string; href: string }>;
}

const MODULE_ICONS = {
  routines: Sun,
  review: Sparkles,
  automation: Zap,
  notifications: Bell,
} as const;

const STATUS_STYLE = {
  done: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/25",
  suggested: "bg-primary/15 text-primary border-primary/30",
  idle: "bg-muted/40 text-muted-foreground border-border/40",
};

export default function DayEngineCard() {
  const [overview, setOverview] = useState<DayOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const { isOffline } = useOffline();

  useEffect(() => {
    loadDayOverviewWithFallback()
      .then(setOverview)
      .finally(() => setLoading(false));

    function refresh() {
      void loadDayOverviewWithFallback().then(setOverview);
    }
    window.addEventListener("offline-data-refreshed", refresh);
    window.addEventListener("offline-queue-flushed", refresh);
    window.addEventListener("offline-data-hydrated", refresh);
    return () => {
      window.removeEventListener("offline-data-refreshed", refresh);
      window.removeEventListener("offline-queue-flushed", refresh);
      window.removeEventListener("offline-data-hydrated", refresh);
    };
  }, []);

  if (loading) {
    return (
      <GlassPanel className="flex items-center justify-center py-10">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </GlassPanel>
    );
  }

  if (!overview) return null;

  const phaseLabel =
    overview.phase === "morning"
      ? "Morning"
      : overview.phase === "evening"
        ? "Evening"
        : "Afternoon";

  return (
    <GlassPanel>
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <div>
          <h2 className="font-semibold text-sm">Today&apos;s flow</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {phaseLabel} · {new Date(overview.date + "T12:00:00").toLocaleDateString(undefined, {
              weekday: "long",
              month: "short",
              day: "numeric",
            })}
          </p>
        </div>
        {overview.inboxPending > 0 && (
          <Link
            href="/dashboard/inbox"
            className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20"
          >
            <Inbox className="w-3.5 h-3.5" />
            {overview.inboxPending} capture{overview.inboxPending !== 1 ? "s" : ""}
          </Link>
        )}
        {isOffline && (
          <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
            Offline snapshot
          </span>
        )}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {(Object.keys(overview.modules) as Array<keyof typeof overview.modules>).map((key) => {
          const mod = overview.modules[key];
          const Icon = MODULE_ICONS[key];
          return (
            <Link
              key={key}
              href={mod.href}
              className="flex items-center gap-3 p-3 rounded-xl border border-border/40 hover:border-primary/30 hover:bg-primary/5 transition-colors group"
            >
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium">{mod.label}</p>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full border capitalize ${STATUS_STYLE[mod.status]}`}
                  >
                    {mod.status}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{mod.detail}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </Link>
          );
        })}
      </div>

      {overview.suggestions.length > 0 && !isOffline && (
        <div className="mt-4 pt-4 border-t border-border/30 space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Suggested next
          </p>
          {overview.suggestions.slice(0, 2).map((s) => (
            <Link
              key={s.href + s.title}
              href={`/dashboard/ai/chat?prompt=${encodeURIComponent(`${s.title}: ${s.body}`)}`}
              className="block text-sm p-2.5 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors"
            >
              <span className="font-medium">{s.title}</span>
              <span className="text-muted-foreground"> — {s.body}</span>
            </Link>
          ))}
        </div>
      )}
    </GlassPanel>
  );
}
