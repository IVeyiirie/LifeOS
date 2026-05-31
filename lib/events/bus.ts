import { EventEmitter } from "node:events";

import { append, readRecent } from "./journal";
import { appEventSchema, type AppEvent, type EventHandler, EventType } from "./types";

// ── In-Memory Journal (for fast history access) ──────────────────────────────

const journal: AppEvent[] = [];

// ── Event Bus ────────────────────────────────────────────────────────────────

export class EventBus {
  private emitter = new EventEmitter();

  /**
   * Emit an event to all subscribers and persist to the filesystem journal.
   * Validates the event shape before dispatching.
   */
  emit(event: AppEvent): void {
    const parsed = appEventSchema.safeParse(event);
    if (!parsed.success) {
      console.warn("[events] Dropping invalid event:", parsed.error.issues);
      return;
    }

    const valid = parsed.data;

    // Persist to filesystem (fire-and-forget)
    append(valid).catch((err) => {
      console.error("[events] Failed to persist event:", err);
    });

    // Keep in-memory history
    journal.push(valid);

    // Dispatch to subscribers
    this.emitter.emit(valid.type, valid);
    this.emitter.emit("*", valid);
  }

  /**
   * Subscribe to a specific event type.
   * Returns an unsubscribe function.
   */
  subscribe(type: EventType, handler: EventHandler): () => void {
    this.emitter.on(type, handler);
    return () => {
      this.emitter.off(type, handler);
    };
  }

  /**
   * Subscribe to all events.
   * Returns an unsubscribe function.
   */
  subscribeAll(handler: EventHandler): () => void {
    this.emitter.on("*", handler);
    return () => {
      this.emitter.off("*", handler);
    };
  }

  /**
   * Get recent events from the in-memory journal.
   */
  getHistory(limit?: number): AppEvent[] {
    if (limit === undefined) return [...journal];
    return journal.slice(-limit);
  }

  /**
   * Replay persisted events from the filesystem journal to all subscribers.
   * Optionally filter by event type(s).
   */
  async replay(types?: EventType[]): Promise<void> {
    const persisted = await readRecent(7);

    for (const event of persisted) {
      if (types && !types.includes(event.type)) continue;
      this.emitter.emit(event.type, event);
      this.emitter.emit("*", event);
    }
  }
}

// Singleton
export const bus = new EventBus();
