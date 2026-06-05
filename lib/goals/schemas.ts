import { z } from "zod";

export const goalSlugSchema = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[a-z0-9-]+$/);

export const milestoneSchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(200),
  completed: z.boolean().default(false),
  dueDate: z.string().optional(),
});

export const goalSchema = z.object({
  title: z.string().min(1).max(200),
  slug: goalSlugSchema,
  description: z.string().default(""),
  status: z.enum(["active", "completed", "paused"]).default("active"),
  targetDate: z.string().optional(),
  linkedHabits: z.array(z.string()).default([]),
  linkedNotes: z.array(z.string()).default([]),
  milestones: z.array(milestoneSchema).default([]),
  icon: z.string().default("🎯"),
  color: z.string().default("#3B82F6"),
  created: z.string().optional(),
  updated: z.string().optional(),
});

export type Goal = z.infer<typeof goalSchema>;
export type Milestone = z.infer<typeof milestoneSchema>;

export const createGoalSchema = z.object({
  title: z.string().min(1).max(200),
  slug: goalSlugSchema.optional(),
  description: z.string().optional(),
  targetDate: z.string().optional(),
  linkedHabits: z.array(z.string()).optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
});

export const updateGoalSchema = goalSchema.partial().omit({ slug: true });
