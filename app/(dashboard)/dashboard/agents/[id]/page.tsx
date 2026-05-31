"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  Loader2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Activity,
  Save,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { AgentDefinition, AgentRun } from "@/lib/agents/types";

// ── Helpers ────────────────────────────────────────────────────────

function formatRelativeTime(iso: string | undefined): string | null {
  if (!iso) return null;
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatDuration(startedAt: string, completedAt?: string): string {
  if (!completedAt) return "–";
  const diff = new Date(completedAt).getTime() - new Date(startedAt).getTime();
  if (diff < 1000) return `${diff}ms`;
  if (diff < 60000) return `${Math.floor(diff / 1000)}s`;
  const mins = Math.floor(diff / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return `${mins}m ${secs}s`;
}

function scheduleDisplay(schedule: string | null): string {
  return schedule ?? "Manual";
}

// ── Status badge ──────────────────────────────────────────────────

function StatusBadge({ status }: { status: AgentDefinition["status"] }) {
  const config: Record<
    AgentDefinition["status"],
    { label: string; dot: string; styles: string }
  > = {
    idle: {
      label: "Idle",
      dot: "bg-green-500",
      styles:
        "border-green-500/30 bg-green-500/5 text-green-600 dark:text-green-400",
    },
    running: {
      label: "Running",
      dot: "bg-blue-500 animate-pulse",
      styles:
        "border-blue-500/30 bg-blue-500/5 text-blue-600 dark:text-blue-400",
    },
    error: {
      label: "Error",
      dot: "bg-red-500",
      styles: "border-red-500/30 bg-red-500/5 text-red-600 dark:text-red-400",
    },
    disabled: {
      label: "Disabled",
      dot: "bg-gray-400",
      styles: "border-gray-400/30 bg-gray-400/5 text-muted-foreground",
    },
  };

  const c = config[status] ?? config.disabled;

  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-full border", c.styles)}>
      <span className={cn("w-1.5 h-1.5 rounded-full", c.dot)} />
      {c.label}
    </span>
  );
}

// ── Main page ─────────────────────────────────────────────────────

export default function AgentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [agent, setAgent] = useState<AgentDefinition | null>(null);
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Config form state
  const [enabled, setEnabled] = useState(false);
  const [schedule, setSchedule] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fetchAgent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/agents/${id}`);
      if (res.status === 404) {
        setError("Agent not found");
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setAgent(data.agent);
      setRuns(data.runs ?? []);
      // Initialise form state
      setEnabled(data.agent.enabled);
      setSchedule(data.agent.schedule ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load agent");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAgent();
  }, [fetchAgent]);

  // ── Save handler ─────────────────────────────────────────────────

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      const body: Record<string, unknown> = {
        enabled,
        schedule: schedule.trim() || null,
      };

      const res = await fetch(`/api/agents/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }

      const data = await res.json();
      setAgent(data.agent);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  // ── Loading ─────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="h-8 w-64 bg-muted rounded" />
        <div className="h-32 bg-muted/50 rounded-xl" />
        <div className="h-48 bg-muted/50 rounded-xl" />
        <div className="h-32 bg-muted/50 rounded-xl" />
      </div>
    );
  }

  // ── Error / Not found ────────────────────────────────────────────

  if (error || !agent) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/agents"
            className="p-2 rounded-lg hover:bg-muted/60 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Agent</h1>
        </div>
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-3" />
          <p className="text-sm font-medium text-destructive mb-1">
            {error ?? "Agent not found"}
          </p>
          <p className="text-xs text-muted-foreground mb-4">
            The agent could not be loaded or does not exist.
          </p>
          <button
            onClick={fetchAgent}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Loader2 className="w-4 h-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  // ── Stats ────────────────────────────────────────────────────────

  const successRate =
    agent.runCount > 0
      ? Math.round(
          ((agent.runCount - agent.errorCount) / agent.runCount) * 100,
        )
      : null;

  // ── Render ──────────────────────────────────────────────────────

  return (
    <div className="space-y-8 animate-fade-in">
      {/* ═══ Header ═══ */}
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard/agents"
          className="p-2 rounded-lg hover:bg-muted/60 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
        </Link>
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5 text-primary" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight truncate">
                {agent.name}
              </h1>
              <StatusBadge status={agent.status} />
            </div>
            <p className="text-sm text-muted-foreground mt-0.5 line-clamp-1">
              {agent.description}
            </p>
          </div>
        </div>
      </div>

      {/* ═══ Overview ═══ */}
      <section>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Overview
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {/* Schedule */}
          <div className="rounded-xl border border-border/50 bg-card/50 p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
              <Clock className="w-3.5 h-3.5" />
              Schedule
            </div>
            <p className="text-sm font-mono font-medium">
              {scheduleDisplay(agent.schedule)}
            </p>
          </div>

          {/* Run count */}
          <div className="rounded-xl border border-border/50 bg-card/50 p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
              <Activity className="w-3.5 h-3.5" />
              Total Runs
            </div>
            <p className="text-sm font-medium">
              {agent.runCount}
            </p>
          </div>

          {/* Success rate */}
          <div className="rounded-xl border border-border/50 bg-card/50 p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Success Rate
            </div>
            <p
              className={cn(
                "text-sm font-medium",
                successRate !== null && successRate >= 80 && "text-green-600 dark:text-green-400",
                successRate !== null && successRate >= 50 && successRate < 80 && "text-yellow-600 dark:text-yellow-400",
                successRate !== null && successRate < 50 && "text-red-600 dark:text-red-400",
                successRate === null && "text-muted-foreground",
              )}
            >
              {successRate !== null ? `${successRate}%` : "–"}
            </p>
          </div>

          {/* Errors */}
          <div className="rounded-xl border border-border/50 bg-card/50 p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
              <XCircle className="w-3.5 h-3.5" />
              Errors
            </div>
            <p className="text-sm font-medium">
              {agent.errorCount}
            </p>
          </div>
        </div>
      </section>

      {/* ═══ Run History ═══ */}
      <section>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Run History
        </h2>

        {runs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/50 p-8 text-center">
            <Activity className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              No runs yet
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-border/50 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th className="text-left font-medium text-muted-foreground px-4 py-2.5">
                    Time
                  </th>
                  <th className="text-left font-medium text-muted-foreground px-4 py-2.5">
                    Status
                  </th>
                  <th className="text-left font-medium text-muted-foreground px-4 py-2.5 hidden sm:table-cell">
                    Summary
                  </th>
                  <th className="text-right font-medium text-muted-foreground px-4 py-2.5">
                    Duration
                  </th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr
                    key={run.id}
                    className="border-b border-border/30 last:border-0 hover:bg-muted/20 transition-colors"
                  >
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      <span title={new Date(run.startedAt).toLocaleString()}>
                        {formatRelativeTime(run.startedAt)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5",
                          run.success
                            ? "text-green-600 dark:text-green-400"
                            : "text-red-600 dark:text-red-400",
                        )}
                      >
                        {run.success ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span className="text-xs font-medium">
                          {run.success ? "Success" : "Failed"}
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground hidden sm:table-cell max-w-[280px] truncate">
                      {run.summary ?? "–"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground text-right whitespace-nowrap font-mono">
                      {formatDuration(run.startedAt, run.completedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ═══ Config ═══ */}
      <section>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Configuration
        </h2>

        <div className="rounded-xl border border-border/50 bg-card/50 p-5 space-y-5">
          {/* Enable/disable toggle */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Enabled</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {enabled
                  ? "Agent will run on its defined schedule"
                  : "Agent is paused and will not run"}
              </p>
            </div>
            <Switch checked={enabled} onCheckedChange={setEnabled} />
          </div>

          <div className="border-t border-border/30" />

          {/* Schedule input */}
          <div>
            <label
              htmlFor="schedule"
              className="text-sm font-medium block mb-1"
            >
              Schedule
            </label>
            <p className="text-xs text-muted-foreground mb-2">
              Cron expression (e.g. <code className="text-xs bg-muted px-1 rounded">0 9 * * *</code>) or leave empty for manual-only.
            </p>
            <input
              id="schedule"
              type="text"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              placeholder="Cron expression or empty for manual"
              className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-colors"
            />
          </div>

          {/* Save feedback */}
          {saveError && (
            <p className="text-xs text-destructive">{saveError}</p>
          )}
          {saveSuccess && (
            <p className="text-xs text-green-600 dark:text-green-400">
              Configuration saved
            </p>
          )}

          {/* Save button */}
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
