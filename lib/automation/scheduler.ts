/**
 * Cron Scheduler
 *
 * Polls enabled cron-triggered automation rules and dispatches
 * matched rules to the BullMQ automation queue for execution.
 *
 * Phase 5a — Life OS Automation Engine
 */

import { getEnabledRules, updateRule } from "@/lib/automation/store";
import type { AutomationRule, CronTrigger } from "@/lib/automation/types";
import { getAutomationQueue } from "@/lib/queue";
import { executeActions } from "@/lib/automation/actions";

// ── State ──────────────────────────────────────────────────────────

let intervalHandle: ReturnType<typeof setInterval> | null = null;
let running = false;

// ── Cron matching (inline, no external dependency) ─────────────────

function matchField(pattern: string, value: number): boolean {
  if (pattern === "*") return true;
  // Comma-separated list
  return pattern.split(",").some((p) => {
    if (p.includes("/")) {
      const parts = p.split("/");
      if (parts.length < 2) return false;
      const [range, stepStr] = parts;
      const stepNum = parseInt(stepStr!, 10);
      if (isNaN(stepNum) || stepNum === 0) return false;
      if (range === "*") return value % stepNum === 0;
      const rangeParts = range!.split("-");
      const rStart = parseInt(rangeParts[0]!, 10);
      const rEnd = parseInt(rangeParts[1]!, 10);
      if (isNaN(rStart) || isNaN(rEnd)) return false;
      return value >= rStart && value <= rEnd && (value - rStart) % stepNum === 0;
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

function matchCron(expression: string, date: Date): boolean {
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

/**
 * Check whether a cron rule is due to fire.
 * Uses matchCron to check if the cron expression matches the current time
 * and compares against lastRunAt to avoid double-firing.
 */
function isRuleDue(rule: AutomationRule, now: Date): boolean {
  const trigger = rule.trigger as CronTrigger;
  
  // If the current time doesn't match the cron expression, not due
  if (!matchCron(trigger.expression, now)) return false;
  
  // Check if we've already fired within this minute (prevents double-fires
  // when the scheduler ticks more than once per minute)
  if (rule.lastRunAt) {
    const lastRun = new Date(rule.lastRunAt);
    const diffMs = now.getTime() - lastRun.getTime();
    if (diffMs < 60_000) return false;
  }
  
  return true;
}

// ── Core check loop ────────────────────────────────────────────────

/**
 * Check all enabled cron rules and dispatch any that are due.
 */
async function checkCronRules(): Promise<void> {
  const rules = getEnabledRules();
  const now = new Date();

  for (const rule of rules) {
    if (rule.trigger.type !== "cron") continue;

    try {
      if (isRuleDue(rule, now)) {
        console.log(
          `[Scheduler] Dispatching rule: "${rule.name}" (${rule.id})`,
        );

        const queue = await getAutomationQueue();
        if (queue) {
          await queue.add(
            `rule-${rule.id}-${Date.now()}`,
            { ruleId: rule.id, type: "cron" },
            {
              removeOnComplete: 100,
              removeOnFail: 1000,
            },
          );
          updateRule(rule.id, {
            lastRunAt: now.toISOString(),
            runCount: (rule.runCount || 0) + 1,
          });
        } else {
          const results = await executeActions(rule, rule.actions);
          const allOk = results.every((r) => r.success);
          updateRule(rule.id, {
            lastRunAt: now.toISOString(),
            lastRunSuccess: allOk,
            runCount: (rule.runCount || 0) + 1,
          });
        }
      }
    } catch (e) {
      console.error(
        `[Scheduler] Error processing rule "${rule.name}":`,
        e,
      );
    }
  }
}

// ── Public API ─────────────────────────────────────────────────────

/**
 * Initialize the cron scheduler.
 * Polls enabled cron rules every `checkIntervalMs` milliseconds.
 */
export function startScheduler(checkIntervalMs = 60_000): void {
  if (running) {
    console.log("[Scheduler] Already running — skipping duplicate start");
    return;
  }
  running = true;

  console.log(
    `[Scheduler] Starting cron scheduler (check every ${checkIntervalMs}ms)`,
  );

  // Run immediately on start
  checkCronRules().catch((e) =>
    console.error("[Scheduler] Initial check error:", e),
  );

  // Poll on interval
  intervalHandle = setInterval(async () => {
    try {
      await checkCronRules();
    } catch (e) {
      console.error("[Scheduler] Error checking cron rules:", e);
    }
  }, checkIntervalMs);
}

/**
 * Stop the cron scheduler.
 */
export function stopScheduler(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
  running = false;
  console.log("[Scheduler] Cron scheduler stopped");
}

/**
 * Get the current scheduler status.
 */
export function getSchedulerStatus(): {
  running: boolean;
  checkIntervalMs: number;
  rulesCount: number;
} {
  return {
    running,
    checkIntervalMs: 60_000,
    rulesCount: getEnabledRules().filter(
      (r) => r.trigger.type === "cron",
    ).length,
  };
}

/**
 * Force an immediate check cycle.
 * Returns the number of cron rules that were evaluated.
 */
export async function forceRun(): Promise<number> {
  const cronRules = getEnabledRules().filter(
    (r) => r.trigger.type === "cron",
  );
  const count = cronRules.length;
  await checkCronRules();
  return count;
}
