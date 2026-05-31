import { z } from "zod";

export const noteSlugSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must be lowercase alphanumeric with hyphens",
  );

export const createNoteSchema = z.object({
  slug: noteSlugSchema.optional(),
  title: z.string().min(1).max(200),
  content: z.string().max(500_000).default(""),
  templateId: z.string().optional(),
});

export const updateNoteSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    content: z.string().max(500_000).optional(),
  })
  .refine((data) => data.title !== undefined || data.content !== undefined, {
    message: "At least one of title or content is required",
  });

export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
