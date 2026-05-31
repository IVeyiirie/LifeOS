"use client";

import { useState } from "react";
import { Clock, Radio, Check, AlertCircle } from "lucide-react";

// Matches EventType enum from lib/events/types
const EVENT_TYPES = [
  "NoteCreated",
  "NoteUpdated",
  "NoteDeleted",
  "HabitLogged",
  "HabitUnlogged",
  "MoodRecorded",
  "FlashcardReviewed",
  "FlashcardCreated",
  "GraphConnectionAdded",
  "DigestGenerated",
  "AgentRunCompleted",
] as const;

export type TriggerType = "cron" | "event";

export interface TriggerConfig {
  type: TriggerType;
  expression?: string;
  eventType?: string;
  filters?: Record<string, unknown>;
}

interface TriggerInputProps {
  value: TriggerConfig;
  onChange: (config: TriggerConfig) => void;
}

// ── Cron expression validator ─────────────────────────────────────

function isValidCron(expr: string): boolean {
  const parts = expr.trim().split(/\s+/);
  return parts.length === 5 || parts.length === 6;
}

// ── Component ─────────────────────────────────────────────────────

export default function TriggerInput({ value, onChange }: TriggerInputProps) {
  const [cronInput, setCronInput] = useState(value.expression ?? "");
  const [eventType, setEventType] = useState(value.eventType ?? "");

  const cronValid = cronInput.trim() === "" || isValidCron(cronInput);

  function handleTypeSwitch(type: TriggerType) {
    onChange({
      type,
      expression: type === "cron" ? cronInput : undefined,
      eventType: type === "event" ? eventType : undefined,
      filters: type === "event" ? (value.filters ?? {}) : undefined,
    });
  }

  function handleCronChange(val: string) {
    setCronInput(val);
    onChange({ ...value, type: "cron", expression: val, eventType: undefined });
  }

  function handleEventTypeChange(val: string) {
    setEventType(val);
    onChange({ ...value, type: "event", eventType: val, expression: undefined });
  }

  return (
    <div className="space-y-4">
      {/* Trigger type toggle */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => handleTypeSwitch("cron")}
          className={`flex-1 flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl border transition-all ${
            value.type === "cron"
              ? "border-primary/50 bg-primary/5 text-primary font-medium"
              : "border-border/50 text-muted-foreground hover:text-foreground"
          }`}
        >
          <Clock className="w-4 h-4" />
          Schedule (Cron)
        </button>
        <button
          type="button"
          onClick={() => handleTypeSwitch("event")}
          className={`flex-1 flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl border transition-all ${
            value.type === "event"
              ? "border-primary/50 bg-primary/5 text-primary font-medium"
              : "border-border/50 text-muted-foreground hover:text-foreground"
          }`}
        >
          <Radio className="w-4 h-4" />
          App Event
        </button>
      </div>

      {/* Cron expression input */}
      {value.type === "cron" && (
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground block">
            Cron Expression
          </label>
          <div className="relative">
            <input
              type="text"
              value={cronInput}
              onChange={(e) => handleCronChange(e.target.value)}
              placeholder="0 7 * * *"
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 pr-8"
            />
            {cronInput.trim() && (
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
                {cronValid ? (
                  <Check className="w-4 h-4 text-green-500" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-destructive" />
                )}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Format: minute hour day month weekday.{" "}
            <code className="text-primary">0 7 * * *</code> = daily at 7 AM.
            <br />
            Use{" "}
            <a
              href="https://crontab.guru"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-2"
            >
              crontab.guru
            </a>{" "}
            to build expressions.
          </p>
          {cronInput.trim() && cronValid && (
            <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1.5">
              <Check className="w-3 h-3" />
              Valid cron expression ({cronInput.trim().split(/\s+/).length} fields)
            </p>
          )}
        </div>
      )}

      {/* Event type dropdown */}
      {value.type === "event" && (
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground block">
            Event Type
          </label>
          <select
            value={eventType}
            onChange={(e) => handleEventTypeChange(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">Select an event type...</option>
            {EVENT_TYPES.map((et) => (
              <option key={et} value={et}>
                {et}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            The rule will trigger whenever this event occurs anywhere in the app.
          </p>
        </div>
      )}
    </div>
  );
}
