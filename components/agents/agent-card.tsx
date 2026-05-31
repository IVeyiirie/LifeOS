import Link from "next/link";
import type { AgentDefinition } from "@/lib/agents/types";
import { cn } from "@/lib/utils";

// ── Status config ─────────────────────────────────────────────────

const STATUS_CONFIG: Record<
  AgentDefinition["status"],
  { label: string; color: string }
> = {
  idle: { label: "Idle", color: "bg-green-500" },
  running: { label: "Running", color: "bg-blue-500" },
  error: { label: "Error", color: "bg-red-500" },
  disabled: { label: "Disabled", color: "bg-gray-400" },
};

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

function scheduleLabel(schedule: string | null): string {
  if (!schedule) return "Manual";
  return schedule;
}

// ── Props ──────────────────────────────────────────────────────────

interface AgentCardProps {
  agent: AgentDefinition;
}

// ── Component ──────────────────────────────────────────────────────

export function AgentCard({ agent }: AgentCardProps) {
  const statusCfg = STATUS_CONFIG[agent.status] ?? STATUS_CONFIG.disabled;
  const lastRun = formatRelativeTime(agent.lastRunAt);
  const successRate =
    agent.runCount > 0
      ? Math.round(
          ((agent.runCount - agent.errorCount) / agent.runCount) * 100,
        )
      : null;

  return (
    <Link
      href={`/dashboard/agents/${agent.id}`}
      className="group block rounded-xl border border-border/50 bg-card/50 p-4 hover:bg-muted/30 transition-colors"
    >
      <div className="flex items-start justify-between gap-4">
        {/* Left: info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-medium text-sm truncate">{agent.name}</h3>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-2 py-0.5 text-xs rounded-full border",
                agent.status === "idle" && "border-green-500/30 bg-green-500/5 text-green-600 dark:text-green-400",
                agent.status === "running" && "border-blue-500/30 bg-blue-500/5 text-blue-600 dark:text-blue-400",
                agent.status === "error" && "border-red-500/30 bg-red-500/5 text-red-600 dark:text-red-400",
                agent.status === "disabled" && "border-gray-400/30 bg-gray-400/5 text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "w-1.5 h-1.5 rounded-full",
                  statusCfg.color,
                  agent.status === "running" && "animate-pulse",
                )}
              />
              {statusCfg.label}
            </span>
          </div>

          {agent.description && (
            <p className="text-xs text-muted-foreground line-clamp-1 mb-2">
              {agent.description}
            </p>
          )}

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <span className="text-[10px] font-mono">{scheduleLabel(agent.schedule)}</span>
            </span>
            {agent.runCount > 0 && (
              <>
                <span>&middot;</span>
                <span>
                  {agent.runCount} run{agent.runCount !== 1 ? "s" : ""}
                </span>
              </>
            )}
            {successRate !== null && (
              <>
                <span>&middot;</span>
                <span>
                  {successRate}% success
                </span>
              </>
            )}
            {lastRun && (
              <>
                <span>&middot;</span>
                <span>{lastRun}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
