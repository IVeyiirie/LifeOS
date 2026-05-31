"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Zap,
  ArrowLeft,
  Plus,
  Loader2,
  AlertCircle,
  Clock,
  Radio,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";

interface AutomationRule {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  trigger: { type: "cron" | "event"; expression?: string; eventType?: string };
  actions: Array<{ type: string }>;
  createdAt: string;
  updatedAt: string;
  lastRunAt?: string;
  lastRunSuccess?: boolean;
  runCount: number;
}

export default function AutomationPage() {
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toggling, setToggling] = useState<Set<string>>(new Set());

  const fetchRules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/automation/rules");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setRules(data.rules ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load rules");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  async function toggleRule(rule: AutomationRule) {
    setToggling((prev) => new Set(prev).add(rule.id));
    try {
      const res = await fetch(`/api/automation/rules/${rule.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !rule.enabled }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setRules((prev) =>
        prev.map((r) => (r.id === rule.id ? data.rule : r)),
      );
    } catch {
      // revert optimistic update not needed — re-fetch on error
      fetchRules();
    } finally {
      setToggling((prev) => {
        const next = new Set(prev);
        next.delete(rule.id);
        return next;
      });
    }
  }

  function triggerLabel(rule: AutomationRule): { label: string; icon: React.ReactNode } {
    if (rule.trigger.type === "cron") {
      return {
        label: rule.trigger.expression ?? "–",
        icon: <Clock className="w-3 h-3" />,
      };
    }
    return {
      label: rule.trigger.eventType ?? "–",
      icon: <Radio className="w-3 h-3" />,
    };
  }

  // ── Loading ─────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="h-8 w-48 bg-muted rounded" />
        <div className="h-24 bg-muted/50 rounded-xl" />
        <div className="h-24 bg-muted/50 rounded-xl" />
        <div className="h-24 bg-muted/50 rounded-xl" />
      </div>
    );
  }

  // ── Error ───────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Header />
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-3" />
          <p className="text-sm font-medium text-destructive mb-1">
            Failed to load automation rules
          </p>
          <p className="text-xs text-muted-foreground mb-4">{error}</p>
          <button
            onClick={fetchRules}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Loader2 className="w-4 h-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  // ── Empty ───────────────────────────────────────────────────────

  if (rules.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Header />
        <div className="rounded-xl border border-dashed border-border/50 p-10 text-center">
          <Zap className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <h2 className="text-lg font-semibold mb-1">No automation rules yet</h2>
          <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
            Create your first rule to automate daily digests, flashcards, habit
            reminders, and more.
          </p>
          <Link
            href="/dashboard/automation/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            Create Rule
          </Link>
        </div>
      </div>
    );
  }

  // ── Rule list ───────────────────────────────────────────────────

  return (
    <div className="space-y-6 animate-fade-in">
      <Header />

      <div className="space-y-3">
        {rules.map((rule) => {
          const trig = triggerLabel(rule);
          return (
            <Link
              key={rule.id}
              href={`/dashboard/automation/${rule.id}`}
              className="group block rounded-xl border border-border/50 bg-card/50 p-4 hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                {/* Left: info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium text-sm truncate">
                      {rule.name}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full border ${
                        rule.trigger.type === "cron"
                          ? "border-primary/30 bg-primary/5 text-primary"
                          : "border-chart-2/30 bg-chart-2/5 text-chart-2"
                      }`}
                    >
                      {trig.icon}
                      {trig.label}
                    </span>
                  </div>
                  {rule.description && (
                    <p className="text-xs text-muted-foreground line-clamp-1 mb-2">
                      {rule.description}
                    </p>
                  )}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>
                      {rule.actions.length} action
                      {rule.actions.length !== 1 ? "s" : ""}
                    </span>
                    <span>&middot;</span>
                    <span>
                      {rule.runCount > 0
                        ? `${rule.runCount} run${rule.runCount !== 1 ? "s" : ""}`
                        : "Never run"}
                    </span>
                    {rule.lastRunAt && (
                      <>
                        <span>&middot;</span>
                        <span className="flex items-center gap-1">
                          {rule.lastRunSuccess ? (
                            <CheckCircle2 className="w-3 h-3 text-green-500" />
                          ) : (
                            <XCircle className="w-3 h-3 text-destructive" />
                          )}
                          {formatRelativeTime(rule.lastRunAt)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Right: toggle */}
                <div
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!toggling.has(rule.id)) toggleRule(rule);
                  }}
                >
                  {toggling.has(rule.id) ? (
                    <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                  ) : (
                    <Switch
                      checked={rule.enabled}
                      onCheckedChange={() => toggleRule(rule)}
                    />
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// ── Header ────────────────────────────────────────────────────────

function Header() {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard"
          className="p-2 rounded-lg hover:bg-muted/60 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Zap className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Automation</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Trigger actions from events and schedules
            </p>
          </div>
        </div>
      </div>
      <Link
        href="/dashboard/automation/new"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
      >
        <Plus className="w-4 h-4" />
        Create Rule
      </Link>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
