import { z } from "zod";

export const habitSlugSchema = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[a-z0-9-]+$/);

export const habitSchema = z.object({
  title: z.string().min(1).max(200),
  slug: habitSlugSchema,
  description: z.string().default(""),
  frequency: z.enum(["daily", "weekly", "monthly"]).default("daily"),
  target: z.number().int().min(1).default(1),
  icon: z.string().default("📝"),
  color: z.string().default("#8B5CF6"),
  created: z.string().optional(),
  updated: z.string().optional(),
});

export type Habit = z.infer<typeof habitSchema>;

export const habitLogSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  habitSlug: z.string(),
  completed: z.boolean().default(true),
  count: z.number().int().min(0).default(1),
  note: z.string().default(""),
  mood: z.number().int().min(1).max(10).optional(),
});

export type HabitLog = z.infer<typeof habitLogSchema>;

export const createHabitSchema = z.object({
  title: z.string().min(1).max(200),
  slug: habitSlugSchema.optional(),
  description: z.string().optional(),
  frequency: z.enum(["daily", "weekly", "monthly"]).optional(),
  target: z.number().int().min(1).optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
});

export const updateHabitSchema = createHabitSchema.omit({ slug: true }).partial();

export const logHabitSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  completed: z.boolean().default(true),
  count: z.number().int().min(0).default(1),
  note: z.string().optional(),
  mood: z.number().int().min(1).max(10).optional(),
});
