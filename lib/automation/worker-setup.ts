/**
 * Automation Worker Setup
 *
 * Starts the cron scheduler and BullMQ worker for the automation queue.
 * Runs inside the background worker process (worker.ts).
 */

import { startScheduler } from "@/lib/automation/scheduler";
import { createWorker } from "@/lib/queue";
import { getRule, updateRule } from "@/lib/automation/store";
import type { AutomationAction } from "@/lib/automation/types";

// ── Scheduler ──────────────────────────────────────────────────────

// Start polling enabled cron rules
startScheduler();

// ── Action executor ────────────────────────────────────────────────

/**
 * Execute a single action and return its result.
 * Each action type is handled here; as the actions library grows
 * this dispatcher can be extracted to lib/automation/actions/.
 */
async function executeAction(
  action: AutomationAction,
): Promise<{ success: boolean; error?: string }> {
  switch (action.type) {
    case "create_note": {
      // Stub — will be wired to the notes engine in a later phase
      console.log(`[Worker] create_note: "${action.title}"`);
      return { success: true };
    }

    case "send_notification": {
      // Stub — will be wired to the notification engine
      console.log(`[Worker] send_notification: "${action.title}"`);
      return { success: true };
    }

    case "run_script": {
      try {
        // eslint-disable-next-line no-eval
        const result = eval(action.script);
        console.log(`[Worker] run_script result:`, result);
        return { success: true };
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        console.error(`[Worker] run_script failed:`, message);
        return { success: false, error: message };
      }
    }

    case "call_api": {
      try {
        const response = await fetch(action.url, {
          method: action.method,
          headers: { "Content-Type": "application/json", ...action.headers },
          body: action.body,
        });
        if (!response.ok) {
          return { success: false, error: `HTTP ${response.status}` };
        }
        return { success: true };
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        return { success: false, error: message };
      }
    }

    case "generate_flashcards": {
      // Stub — will be wired to the flashcard engine
      console.log(
        `[Worker] generate_flashcards: from "${action.sourceNoteSlug ?? "unspecified"}"`,
      );
      return { success: true };
    }

    default:
      return { success: false, error: `Unknown action type: ${(action as any).type}` };
  }
}

/**
 * Execute all actions for a rule.
 */
async function executeActions(
  actions: AutomationAction[],
): Promise<{ success: boolean; error?: string }[]> {
  const results: { success: boolean; error?: string }[] = [];
  for (const action of actions) {
    const result = await executeAction(action);
    results.push(result);
    if (!result.success) {
      // Stop execution on first failure
      break;
    }
  }
  return results;
}

// ── BullMQ worker ──────────────────────────────────────────────────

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
    const results = await executeActions(rule.actions);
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

// Handle worker errors
automationWorker.on("error", (err) => {
  console.error("[Worker] Automation worker error:", err);
});

automationWorker.on("failed", (job, err) => {
  console.error(
    `[Worker] Job ${job?.id} failed:`,
    err.message,
  );
});

export { automationWorker };
