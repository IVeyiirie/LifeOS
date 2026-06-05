import { z } from "zod";

export const taskSchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(300),
  description: z.string().default(""),
  completed: z.boolean().default(false),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  dueDate: z.string().optional(),
  goalSlug: z.string().optional(),
  noteSlug: z.string().optional(),
  created: z.string(),
  updated: z.string(),
});

export type Task = z.infer<typeof taskSchema>;

export const createTaskSchema = z.object({
  title: z.string().min(1).max(300),
  description: z.string().optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  dueDate: z.string().optional(),
  goalSlug: z.string().optional(),
  noteSlug: z.string().optional(),
});

export const updateTaskSchema = taskSchema.partial().omit({ id: true, created: true });
