import { z } from "zod";

// ── Event Type Enum ──────────────────────────────────────────────────────────

export enum EventType {
  NoteCreated = "NoteCreated",
  NoteUpdated = "NoteUpdated",
  NoteDeleted = "NoteDeleted",
  HabitLogged = "HabitLogged",
  HabitUnlogged = "HabitUnlogged",
  MoodRecorded = "MoodRecorded",
  FlashcardReviewed = "FlashcardReviewed",
  FlashcardCreated = "FlashcardCreated",
  GraphConnectionAdded = "GraphConnectionAdded",
  DigestGenerated = "DigestGenerated",
  AgentRunCompleted = "AgentRunCompleted",
}

// ── Zod Schemas ──────────────────────────────────────────────────────────────

export const eventTypeSchema = z.nativeEnum(EventType);

export const appEventSchema = z.object({
  id: z.string().uuid(),
  type: eventTypeSchema,
  timestamp: z.string().datetime({ offset: true }),
  payload: z.record(z.string(), z.unknown()),
  source: z.string().min(1).max(120),
});

export type AppEvent = z.infer<typeof appEventSchema>;

export type EventHandler = (event: AppEvent) => void;
