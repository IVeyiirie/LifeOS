/**
 * Automation Rule Types
 *
 * Defines the type system for Life OS automation rules.
 * Rules define triggers (cron or app event), optional conditions,
 * and actions to execute.
 */

// ── Trigger types ──────────────────────────────────────────────────

export interface CronTrigger {
  type: "cron";
  expression: string; // standard cron expression: "0 7 * * *" = daily 7am
}

export interface EventTrigger {
  type: "event";
  eventType: string; // matches EventType from lib/events
  filters?: Record<string, unknown>; // optional event payload filters
}

export type AutomationTrigger = CronTrigger | EventTrigger;

// ── Action types ───────────────────────────────────────────────────

export interface CreateNoteAction {
  type: "create_note";
  templateId?: string;
  title: string;
  content: string;
  tags?: string[];
}

export interface SendNotificationAction {
  type: "send_notification";
  title: string;
  body: string;
}

export interface RunScriptAction {
  type: "run_script";
  script: string; // JavaScript code to eval
}

export interface CallApiAction {
  type: "call_api";
  url: string;
  method: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
}

export interface GenerateFlashcardsAction {
  type: "generate_flashcards";
  sourceNoteSlug?: string;
  count?: number;
}

export type AutomationAction =
  | CreateNoteAction
  | SendNotificationAction
  | RunScriptAction
  | CallApiAction
  | GenerateFlashcardsAction;

// ── Full rule ──────────────────────────────────────────────────────

export interface AutomationRule {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  trigger: AutomationTrigger;
  conditions?: Record<string, unknown>; // future: condition expressions
  actions: AutomationAction[];
  createdAt: string;
  updatedAt: string;
  lastRunAt?: string;
  lastRunSuccess?: boolean;
  runCount: number;
}

// ── Input types (no auto-generated fields) ─────────────────────────

export type CreateRuleInput = Omit<
  AutomationRule,
  "id" | "createdAt" | "updatedAt" | "lastRunAt" | "lastRunSuccess" | "runCount"
>;

export type UpdateRuleInput = Partial<
  Omit<AutomationRule, "id" | "createdAt" | "updatedAt">
>;
