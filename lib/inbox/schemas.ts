import { z } from "zod";

export const inboxItemSchema = z.object({
  id: z.string(),
  text: z.string().min(1).max(5000),
  capturedAt: z.string(),
  status: z.enum(["pending", "triaged", "dismissed"]).default("pending"),
  triagedTo: z
    .object({
      type: z.enum(["note", "task", "goal"]),
      id: z.string(),
      label: z.string().optional(),
    })
    .optional(),
});

export type InboxItem = z.infer<typeof inboxItemSchema>;

export const captureSchema = z.object({
  text: z.string().min(1).max(5000),
});

export const triageSchema = z.object({
  action: z.enum(["note", "task", "goal", "dismiss"]),
  goalSlug: z.string().optional(),
});
