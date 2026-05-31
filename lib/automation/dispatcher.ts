/**
 * Automation Rule Dispatcher
 *
 * Subscribes to the application event bus, evaluates all enabled
 * automation rules against each event, and dispatches matching
 * rules for action execution.
 *
 * Usage (worker or server entry):
 *   import { initializeRuleDispatcher } from "@/lib/automation/dispatcher";
 *   const cleanup = initializeRuleDispatcher();
 *   // on shutdown: cleanup();
 */

import { bus, EventBus } from "@/lib/events/bus";
import { getEnabledRules, updateRule } from "@/lib/automation/store";
import { evaluateRule } from "@/lib/automation/evaluator";
import { executeActions } from "@/lib/automation/actions";

let initialized = false;

/**
 * Subscribe the rule dispatcher to the event bus.
 *
 * Returns an unsubscribe function for graceful shutdown.
 */
export function initializeRuleDispatcher(eventBus?: EventBus): () => void {
  if (initialized) {
    console.warn(
      "[Automation Dispatcher] Already initialized — returning noop cleanup.",
    );
    return () => {};
  }
  initialized = true;

  const targetBus = eventBus || bus;

  const unsubscribe = targetBus.subscribeAll(async (event) => {
    const rules = getEnabledRules();

    for (const rule of rules) {
      if (evaluateRule(rule, event)) {
        const results = await executeActions(rule, rule.actions);
        const allOk = results.every((r) => r.success);

        try {
          updateRule(rule.id, {
            lastRunAt: new Date().toISOString(),
            lastRunSuccess: allOk,
            runCount: (rule.runCount || 0) + 1,
          });
        } catch (err) {
          console.error(
            `[Automation Dispatcher] Failed to persist run stats for rule ${rule.id}:`,
            err,
          );
        }
      }
    }
  });

  return unsubscribe;
}
