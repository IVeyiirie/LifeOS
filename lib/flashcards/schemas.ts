import { z } from "zod";

export const SM2_EASE_MIN = 1.3;
export const SM2_EASE_MAX = 5.0;

export const flashcardSchema = z.object({
  id: z.string().uuid(),
  deck: z.string().min(1).max(100),
  front: z.string().min(1).max(1000),
  back: z.string().min(1).max(5000),
  tags: z.array(z.string()).default([]),
  created: z.string(),
  updated: z.string(),
  // SM-2 fields
  due: z.string(),          // ISO date string
  interval: z.number().int().min(0),     // days
  ease: z.number().min(1.3).max(5.0),   // multiplier
  reps: z.number().int().min(0),        // consecutive correct reps
});

export type Flashcard = z.infer<typeof flashcardSchema>;

export const createFlashcardSchema = z.object({
  front: z.string().min(1).max(1000),
  back: z.string().min(1).max(5000),
  deck: z.string().min(1).max(100).default("default"),
  tags: z.array(z.string()).default([]),
});

export const reviewFlashcardSchema = z.object({
  quality: z.number().int().min(0).max(5), // SM-2 quality: 0-5
});
