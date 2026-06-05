/**
 * Automation Worker Setup
 *
 * Starts the cron scheduler and BullMQ worker for the automation queue.
 * Runs inside the background worker process (worker.ts).
 */

import { startScheduler } from "@/lib/automation/scheduler";
import { createWorker, isRedisAvailable } from "@/lib/queue";
import { getRule, updateRule } from "@/lib/automation/store";
import { executeActions } from "@/lib/automation/actions";

startScheduler();

void (async () => {
  if (!(await isRedisAvailable())) {
    console.log("[Worker] No Redis — automation cron runs inline via scheduler");
    return;
  }

  const automationWorker = createWorker("automation", async (job) => {
    const { ruleId } = job.data;
    if (!ruleId) {
      console.warn("[Worker] Received job without ruleId — skipping");
      return;
    }

    const rule = getRule(ruleId);
    if (!rule) {
      console.warn(`[Worker] Rule not found: ${ruleId} — skipping`);
      return;
    }
    if (!rule.enabled) {
      console.warn(`[Worker] Rule "${rule.name}" is disabled — skipping`);
      return;
    }

    console.log(`[Worker] Executing rule: "${rule.name}" (${rule.id})`);

    try {
      const results = await executeActions(rule, rule.actions);
      const allOk = results.every((r) => r.success);

      updateRule(ruleId, {
        lastRunAt: new Date().toISOString(),
        lastRunSuccess: allOk,
        runCount: (rule.runCount || 0) + 1,
      });

      console.log(
        `[Worker] Rule "${rule.name}" completed: ${allOk ? "OK" : "FAILED"}`,
      );

      if (!allOk) {
        const failed = results.filter((r) => !r.success);
        console.error(
          `[Worker] Rule "${rule.name}" failures:`,
          failed.map((f) => f.error),
        );
      }
    } catch (e) {
      console.error(`[Worker] Rule "${rule.name}" threw:`, e);

      updateRule(ruleId, {
        lastRunAt: new Date().toISOString(),
        lastRunSuccess: false,
        runCount: (rule.runCount || 0) + 1,
      });
    }
  });

  if (!automationWorker) return;

  automationWorker.on("error", (err) => {
    console.error("[Worker] Automation worker error:", err);
  });

  automationWorker.on("failed", (job, err) => {
    console.error(`[Worker] Job ${job?.id} failed:`, err.message);
  });
})();
