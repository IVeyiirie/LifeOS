export type CalendarEntityType =
  | "task"
  | "goal"
  | "milestone"
  | "habit"
  | "flashcard"
  | "note"
  | "inbox"
  | "routine";

export type CalendarEventKind =
  | "due"
  | "target"
  | "logged"
  | "updated"
  | "captured"
  | "scheduled";

export type CalendarEvent = {
  id: string;
  entityType: CalendarEntityType;
  kind: CalendarEventKind;
  date: string;
  datetime?: string;
  title: string;
  subtitle?: string;
  href: string;
  completed?: boolean;
};

export type CalendarResponse = {
  start: string;
  end: string;
  events: CalendarEvent[];
  countsByDate: Record<string, number>;
};
