"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3, RefreshCw } from "lucide-react";

type UsageReport = {
  snapshot: {
    inputTokens: number;
    outputTokens: number;
    cacheHitTokens: number;
    cacheMissTokens: number;
    requestCount: number;
  };
  model: string;
  sessionStartedAt: string;
  sessionUptimeHours: number;
  projectedMonthly: {
    inputTokens: number;
    outputTokens: number;
    costUsd: { low: number; high: number; mid: number };
  };
  sessionCostUsd: { low: number; high: number; mid: number };
};

function fmtTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function fmtUsd(n: number): string {
  if (n < 0.01) return "<$0.01";
  return `$${n.toFixed(2)}`;
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-muted/30 border border-border/40 p-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="text-lg font-semibold mt-1 tabular-nums">{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}

export default function AiUsagePanel() {
  const [report, setReport] = useState<UsageReport | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUsage = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/usage");
      if (res.ok) setReport(await res.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsage();
    const interval = setInterval(fetchUsage, 15_000);
    return () => clearInterval(interval);
  }, [fetchUsage]);

  if (loading && !report) {
    return <div className="h-40 rounded-xl bg-muted/30 animate-pulse" />;
  }

  if (!report) {
    return (
      <p className="text-sm text-muted-foreground">
        Could not load usage data. Restart the dev server and try again.
      </p>
    );
  }

  const { snapshot, projectedMonthly, sessionCostUsd } = report;
  const hasCache = snapshot.cacheHitTokens > 0 || snapshot.cacheMissTokens > 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Model: <span className="font-mono text-foreground">{report.model}</span>
          {" · "}
          Session: {report.sessionUptimeHours}h
          {" · "}
          {snapshot.requestCount} tracked API call{snapshot.requestCount !== 1 ? "s" : ""}
        </p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            fetchUsage();
          }}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50"
          title="Refresh"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Stat label="Input (session)" value={fmtTokens(snapshot.inputTokens)} />
        <Stat label="Output (session)" value={fmtTokens(snapshot.outputTokens)} />
        <Stat
          label="Session cost"
          value={fmtUsd(sessionCostUsd.mid)}
          sub={`${fmtUsd(sessionCostUsd.low)} – ${fmtUsd(sessionCostUsd.high)}`}
        />
        <Stat
          label="Projected / month"
          value={fmtUsd(projectedMonthly.costUsd.mid)}
          sub={`${fmtUsd(projectedMonthly.costUsd.low)} – ${fmtUsd(projectedMonthly.costUsd.high)}`}
        />
      </div>

      {hasCache && (
        <div className="grid grid-cols-2 gap-3">
          <Stat
            label="Cache hit tokens"
            value={fmtTokens(snapshot.cacheHitTokens)}
            sub="DeepSeek context cache"
          />
          <Stat
            label="Cache miss tokens"
            value={fmtTokens(snapshot.cacheMissTokens)}
          />
        </div>
      )}

      <div className="rounded-xl bg-primary/5 border border-primary/15 p-3 text-xs text-muted-foreground space-y-1">
        <p className="flex items-center gap-1.5 text-foreground font-medium">
          <BarChart3 className="w-3.5 h-3.5 text-primary" />
          Monthly projection
        </p>
        <p>
          At your current session rate (~{fmtTokens(projectedMonthly.inputTokens)} input /{" "}
          {fmtTokens(projectedMonthly.outputTokens)} output per month), estimated spend is{" "}
          <span className="text-foreground font-medium">
            {fmtUsd(projectedMonthly.costUsd.mid)}/mo
          </span>{" "}
          on DeepSeek V4 Flash.
        </p>
        <p className="text-[10px] pt-1 opacity-80">
          Counts reset when the dev server restarts. Tracks harness, digest, and agent JSON calls —
          streaming chat/tutor may not appear until those routes report usage. Hindsight runs
          separately in its container.
        </p>
      </div>
    </div>
  );
}
