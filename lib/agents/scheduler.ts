/**
 * Agent Scheduler
 *
 * Polls enabled agents on a schedule and dispatches matched
 * cron-triggered agents to the BullMQ agents queue.
 *
 * Phase 5b — Life OS Agent Runtime
 */

import { getEnabledAgents, updateAgent } from "./store";
import { getAgentQueue } from "@/lib/queue";
import { executeAgent } from "./runtime";
import type { AgentDefinition } from "./types";

// ── State ──────────────────────────────────────────────────────────

let intervalHandle: ReturnType<typeof setInterval> | null = null;
let running = false;

// ── Cron matching (inline, no external dependency) ─────────────────

function matchField(pattern: string, value: number): boolean {
  if (pattern === "*") return true;
  return pattern.split(",").some((p) => {
    if (p.includes("/")) {
      const parts = p.split("/");
      if (parts.length < 2) return false;
      const [range, stepStr] = parts;
      const step = parseInt(stepStr!, 10);
      if (isNaN(step) || step === 0) return false;
      if (range === "*") return value % step === 0;
      const rangeParts = range!.split("-");
      const rStart = parseInt(rangeParts[0]!, 10);
      const rEnd = parseInt(rangeParts[1]!, 10);
      if (isNaN(rStart) || isNaN(rEnd)) return false;
      return value >= rStart && value <= rEnd && (value - rStart) % step === 0;
    }
    if (p.includes("-")) {
      const parts = p.split("-");
      const s = parseInt(parts[0]!, 10);
      const e = parseInt(parts[1]!, 10);
      if (isNaN(s) || isNaN(e)) return false;
      return value >= s && value <= e;
    }
    return parseInt(p, 10) === value;
  });
}

function matchSimpleCron(expression: string, date: Date): boolean {
  const parts = expression.trim().split(/\s+/);
  if (parts.length < 5) return false;
  const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;
  return (
    matchField(minute!, date.getMinutes()) &&
    matchField(hour!, date.getHours()) &&
    matchField(dayOfMonth!, date.getDate()) &&
    matchField(month!, date.getMonth() + 1) &&
    matchField(dayOfWeek!, date.getDay())
  );
}

// ── Core check loop ────────────────────────────────────────────────

async function checkScheduledAgents(): Promise<void> {
  const agents = getEnabledAgents();
  const now = new Date();

  for (const agent of agents) {
    if (!agent.schedule) continue; // manual-only

    try {
      if (!matchSimpleCron(agent.schedule, now)) continue;

      // Prevent double-fire within same minute
      if (agent.lastRunAt) {
        const lastRun = new Date(agent.lastRunAt);
        if (now.getTime() - lastRun.getTime() < 60_000) continue;
      }

      console.log(
        `[AgentScheduler] Dispatching agent: "${agent.name}" (${agent.id})`,
      );

      const queue = await getAgentQueue();
      if (queue) {
        await queue.add(
          `agent-${agent.id}-${Date.now()}`,
          { agentId: agent.id },
          {
            removeOnComplete: 100,
            removeOnFail: 1000,
          },
        );
      } else {
        await executeAgent(agent.id);
      }

      updateAgent(agent.id, {
        lastRunAt: now.toISOString(),
        runCount: (agent.runCount || 0) + 1,
      });
    } catch (e) {
      console.error(
        `[AgentScheduler] Error processing agent "${agent.name}":`,
        e,
      );
    }
  }
}

// ── Public API ─────────────────────────────────────────────────────

/**
 * Initialize the agent scheduler.
 * Polls enabled agents every `checkIntervalMs` milliseconds.
 */
export function startAgentScheduler(checkIntervalMs = 60_000): void {
  if (running) {
    console.log("[AgentScheduler] Already running — skipping duplicate start");
    return;
  }
  running = true;

  console.log(
    `[AgentScheduler] Starting agent scheduler (check every ${checkIntervalMs}ms)`,
  );

  // Run immediately on start
  checkScheduledAgents().catch((e) =>
    console.error("[AgentScheduler] Initial check error:", e),
  );

  // Poll on interval
  intervalHandle = setInterval(async () => {
    try {
      await checkScheduledAgents();
    } catch (e) {
      console.error("[AgentScheduler] Error checking agents:", e);
    }
  }, checkIntervalMs);
}

/**
 * Stop the agent scheduler.
 */
export function stopAgentScheduler(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
  running = false;
  console.log("[AgentScheduler] Agent scheduler stopped");
}

/**
 * Get the current agent scheduler status.
 */
export function getAgentSchedulerStatus(): {
  running: boolean;
  checkIntervalMs: number;
  agentsCount: number;
} {
  return {
    running,
    checkIntervalMs: 60_000,
    agentsCount: getEnabledAgents().filter((a) => a.schedule !== null).length,
  };
}
