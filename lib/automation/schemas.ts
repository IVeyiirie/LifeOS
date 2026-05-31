import { z } from "zod";

// ── Trigger schemas ────────────────────────────────────────────────

const cronTriggerSchema = z.object({
  type: z.literal("cron"),
  expression: z
    .string()
    .min(1, "Cron expression is required")
    .refine(
      (val) => {
        // Basic cron expression validation: 5 or 6 space-separated fields
        const parts = val.trim().split(/\s+/);
        return parts.length === 5 || parts.length === 6;
      },
      { message: "Invalid cron expression — must have 5 or 6 fields" },
    ),
});

const eventTriggerSchema = z.object({
  type: z.literal("event"),
  eventType: z.string().min(1, "Event type is required"),
  filters: z.record(z.string(), z.unknown()).optional(),
});

const automationTriggerSchema = z.discriminatedUnion("type", [
  cronTriggerSchema,
  eventTriggerSchema,
]);

// ── Action schemas ─────────────────────────────────────────────────

const createNoteActionSchema = z.object({
  type: z.literal("create_note"),
  templateId: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  content: z.string().default(""),
  tags: z.array(z.string()).optional(),
});

const sendNotificationActionSchema = z.object({
  type: z.literal("send_notification"),
  title: z.string().min(1, "Notification title is required"),
  body: z.string().min(1, "Notification body is required"),
});

const runScriptActionSchema = z.object({
  type: z.literal("run_script"),
  script: z.string().min(1, "Script content is required"),
});

const callApiActionSchema = z.object({
  type: z.literal("call_api"),
  url: z.string().url("Must be a valid URL"),
  method: z.enum(["GET", "POST"]),
  headers: z.record(z.string(), z.string()).optional(),
  body: z.string().optional(),
});

const generateFlashcardsActionSchema = z.object({
  type: z.literal("generate_flashcards"),
  sourceNoteSlug: z.string().optional(),
  count: z.number().int().positive().optional(),
});

const automationActionSchema = z.discriminatedUnion("type", [
  createNoteActionSchema,
  sendNotificationActionSchema,
  runScriptActionSchema,
  callApiActionSchema,
  generateFlashcardsActionSchema,
]);

// ── Full rule schema ───────────────────────────────────────────────

export const automationRuleSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, "Rule name is required").max(200),
  description: z.string().optional(),
  enabled: z.boolean(),
  trigger: automationTriggerSchema,
  conditions: z.record(z.string(), z.unknown()).optional(),
  actions: z.array(automationActionSchema).min(1, "At least one action is required"),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  lastRunAt: z.string().datetime().optional(),
  lastRunSuccess: z.boolean().optional(),
  runCount: z.number().int().nonnegative(),
});

// ── Input schemas (for API validation) ────────────────────────────

export const createRuleSchema = z.object({
  name: z.string().min(1, "Rule name is required").max(200),
  description: z.string().optional(),
  enabled: z.boolean().default(true),
  trigger: automationTriggerSchema,
  conditions: z.record(z.string(), z.unknown()).optional(),
  actions: z.array(automationActionSchema).min(1, "At least one action is required"),
});

export const updateRuleSchema = z
  .object({
    name: z.string().min(1).max(200).optional(),
    description: z.string().optional(),
    enabled: z.boolean().optional(),
    trigger: automationTriggerSchema.optional(),
    conditions: z.record(z.string(), z.unknown()).optional(),
    actions: z.array(automationActionSchema).min(1).optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided for update" },
  );

// ── Inferred types ─────────────────────────────────────────────────

export type CreateRuleInput = z.infer<typeof createRuleSchema>;
export type UpdateRuleInput = z.infer<typeof updateRuleSchema>;
export type AutomationRuleRecord = z.infer<typeof automationRuleSchema>;
