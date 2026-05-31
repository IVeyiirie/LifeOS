/**
 * Automation Rule Evaluator
 *
 * Determines whether an event matches a rule's trigger conditions.
 * Only event-type triggers are evaluated here; cron triggers are
 * handled by the scheduler.
 */

import type { AutomationRule, EventTrigger } from "@/lib/automation/types";
import type { AppEvent } from "@/lib/events/types";

/**
 * Evaluate whether a rule should fire in response to an event.
 *
 * Returns `true` when:
 *   - The rule is enabled
 *   - The trigger type is "event"
 *   - The event type matches (or trigger uses wildcard "*")
 *   - All declared payload filters pass (if any)
 */
export function evaluateRule(
  rule: AutomationRule,
  event: AppEvent,
): boolean {
  if (!rule.enabled) return false;

  // Only evaluate event-type triggers here; cron is handled by the scheduler
  if (rule.trigger.type !== "event") return false;

  const trigger = rule.trigger as EventTrigger;

  // Match event type (wildcard "*" matches everything)
  if (trigger.eventType !== event.type && trigger.eventType !== "*") {
    return false;
  }

  // Apply payload filters if present
  if (trigger.filters && Object.keys(trigger.filters).length > 0) {
    for (const [key, value] of Object.entries(trigger.filters)) {
      const actual = (event.payload as any)?.[key];

      // Strict equality — the filter value is what it must equal
      if (actual !== value) return false;
    }
  }

  return true;
}
