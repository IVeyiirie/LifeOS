/**
 * Automation Engine — barrel export
 *
 * Phase 5a: Rule engine for scheduled and event-driven automation.
 */

// Types
export type {
  AutomationRule,
  AutomationTrigger,
  CronTrigger,
  EventTrigger,
  AutomationAction,
  CreateNoteAction,
  SendNotificationAction,
  RunScriptAction,
  CallApiAction,
  GenerateFlashcardsAction,
  CreateRuleInput,
  UpdateRuleInput,
} from "./types";

// Schemas
export {
  automationRuleSchema,
  createRuleSchema,
  updateRuleSchema,
} from "./schemas";
export type {
  CreateRuleInput as CreateRuleInputSchema,
  UpdateRuleInput as UpdateRuleInputSchema,
  AutomationRuleRecord,
} from "./schemas";

// Store
export {
  listRules,
  getRule,
  createRule,
  updateRule,
  deleteRule,
  getEnabledRules,
} from "./store";
