import { z } from "zod";

export const routineStepSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("habit"), habitSlug: z.string() }),
  z.object({ type: z.literal("task"), title: z.string().optional(), taskId: z.string().optional() }),
  z.object({ type: z.literal("journal"), templateId: z.string().default("daily-journal") }),
  z.object({ type: z.literal("review"), subtype: z.enum(["flashcards", "daily"]).default("daily") }),
  z.object({ type: z.literal("link"), href: z.string(), label: z.string() }),
]);

export const routineSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(100),
  icon: z.string().default("☀️"),
  schedule: z.enum(["morning", "evening", "custom"]).default("custom"),
  steps: z.array(routineStepSchema).default([]),
  enabled: z.boolean().default(true),
  created: z.string(),
  updated: z.string(),
});

export type Routine = z.infer<typeof routineSchema>;
export type RoutineStep = z.infer<typeof routineStepSchema>;

export const createRoutineSchema = z.object({
  name: z.string().min(1).max(100),
  icon: z.string().optional(),
  schedule: z.enum(["morning", "evening", "custom"]).optional(),
  steps: z.array(routineStepSchema).optional(),
});
