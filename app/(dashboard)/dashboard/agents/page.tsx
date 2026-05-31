"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Bot,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Activity,
} from "lucide-react";
import { AgentCard } from "@/components/agents/agent-card";
import type { AgentDefinition } from "@/lib/agents/types";

interface SchedulerStatus {
  running: boolean;
  checkIntervalMs: number;
  agentsCount: number;
}

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentDefinition[]>([]);
  const [scheduler, setScheduler] = useState<SchedulerStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAgents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/agents");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setAgents(data.agents ?? []);
      setScheduler(data.scheduler ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load agents");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  // ── Loading ─────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="h-8 w-48 bg-muted rounded" />
        <div className="grid gap-3">
          <div className="h-24 bg-muted/50 rounded-xl" />
          <div className="h-24 bg-muted/50 rounded-xl" />
          <div className="h-24 bg-muted/50 rounded-xl" />
        </div>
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
            Failed to load agents
          </p>
          <p className="text-xs text-muted-foreground mb-4">{error}</p>
          <button
            onClick={fetchAgents}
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

  if (agents.length === 0) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Header />
        <div className="rounded-xl border border-dashed border-border/50 p-10 text-center">
          <Bot className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
          <h2 className="text-lg font-semibold mb-1">No AI agents yet</h2>
          <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
            Agents are autonomous workers that run on schedules or events.
            They can process notes, generate insights, and automate
            workflows across your Life OS.
          </p>
          <p className="text-xs text-muted-foreground">
            Agents will appear here once they are created by the system or
            through automation.
          </p>
        </div>
      </div>
    );
  }

  // ── Agent list ──────────────────────────────────────────────────

  return (
    <div className="space-y-6 animate-fade-in">
      <Header />

      <div className="grid gap-3">
        {agents.map((agent) => (
          <AgentCard key={agent.id} agent={agent} />
        ))}
      </div>

      {/* Scheduler status */}
      {scheduler && (
        <div className="rounded-xl border border-border/50 bg-card/50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">Scheduler</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    scheduler.running
                      ? "bg-green-500 animate-pulse"
                      : "bg-gray-400"
                  }`}
                />
                {scheduler.running ? "Running" : "Stopped"}
              </span>
              <span>
                {scheduler.agentsCount} scheduled agent
                {scheduler.agentsCount !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        </div>
      )}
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
            <Bot className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">AI Agents</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Autonomous workers that run on schedules and events
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
