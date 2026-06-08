"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BrainCircuit,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileText,
  Inbox,
  Loader2,
  Plus,
  Sun,
  Target,
  Flag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { CalendarEntityType, CalendarEvent } from "@/lib/calendar/types";
import {
  addLocalMonths,
  addWeeks,
  buildLocalMonthGrid,
  formatLocalDateKey,
  localMonthBounds,
  todayLocalDateKey,
  weekBoundsContaining,
  weekDaysFromStart,
} from "@/lib/dates/local";
import { Button } from "@/components/ui/button";
import { buildLocalCalendar } from "@/lib/offline/calendar-local";
import { getLocalCalendarCache, putLocalCalendarCache } from "@/lib/offline/local-store";
import { createTaskOffline } from "@/lib/offline/mutations";
import { canReachServer } from "@/lib/offline/connectivity";

type CalendarApiResponse = {
  start: string;
  end: string;
  events: CalendarEvent[];
  countsByDate: Record<string, number>;
};

type ViewMode = "month" | "week";

const ENTITY_META: Record<
  CalendarEntityType,
  { label: string; dot: string; Icon: typeof CheckSquare }
> = {
  task: { label: "Tasks", dot: "bg-sky-500", Icon: CheckSquare },
  goal: { label: "Goals", dot: "bg-violet-500", Icon: Target },
  milestone: { label: "Milestones", dot: "bg-purple-400", Icon: Flag },
  habit: { label: "Habits", dot: "bg-emerald-500", Icon: Activity },
  flashcard: { label: "Flashcards", dot: "bg-amber-500", Icon: BrainCircuit },
  note: { label: "Notes", dot: "bg-slate-400", Icon: FileText },
  inbox: { label: "Inbox", dot: "bg-orange-500", Icon: Inbox },
  routine: { label: "Routines", dot: "bg-yellow-500", Icon: Sun },
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function DayCellButton({
  date,
  day,
  today,
  selectedDate,
  dayEvents,
  onSelect,
  compact,
}: {
  date: string;
  day: number;
  today: string;
  selectedDate: string;
  dayEvents: CalendarEvent[];
  onSelect: (date: string) => void;
  compact?: boolean;
}) {
  const isToday = date === today;
  const isSelected = date === selectedDate;

  return (
    <button
      type="button"
      onClick={() => onSelect(date)}
      className={cn(
        "rounded-lg flex flex-col items-stretch text-left transition-colors border overflow-hidden",
        compact ? "min-h-[5.5rem] p-1.5" : "aspect-square items-center justify-start pt-1.5 gap-1 text-sm",
        isSelected
          ? "border-primary/50 bg-primary/10 text-primary"
          : "border-transparent hover:bg-muted/40",
        isToday && !isSelected && "ring-1 ring-primary/30",
      )}
    >
      <span
        className={cn(
          "font-medium shrink-0",
          compact ? "text-xs px-0.5" : "",
          isToday && "text-primary",
        )}
      >
        {day}
      </span>
      {dayEvents.length > 0 && (
        <div className={cn("flex-1 min-h-0 w-full", compact ? "space-y-0.5 mt-1" : "flex flex-wrap gap-0.5 justify-center px-0.5")}>
          {compact
            ? dayEvents.slice(0, 3).map((ev) => (
                <span
                  key={ev.id}
                  className="block text-[9px] leading-tight truncate text-muted-foreground px-0.5"
                >
                  {ev.title}
                </span>
              ))
            : dayEvents.slice(0, 4).map((ev) => (
                <span
                  key={ev.id}
                  className={cn("w-1.5 h-1.5 rounded-full shrink-0", ENTITY_META[ev.entityType].dot)}
                />
              ))}
          {dayEvents.length > (compact ? 3 : 4) && (
            <span className="text-[8px] text-muted-foreground">
              +{dayEvents.length - (compact ? 3 : 4)}
            </span>
          )}
        </div>
      )}
    </button>
  );
}

export default function CalendarView() {
  const today = todayLocalDateKey();
  const initial = new Date();
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [year, setYear] = useState(initial.getFullYear());
  const [month, setMonth] = useState(initial.getMonth() + 1);
  const [selectedDate, setSelectedDate] = useState(today);
  const [data, setData] = useState<CalendarApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<Set<CalendarEntityType>>(
    () => new Set(Object.keys(ENTITY_META) as CalendarEntityType[]),
  );
  const [taskTitle, setTaskTitle] = useState("");
  const [inboxText, setInboxText] = useState("");
  const [quickAddBusy, setQuickAddBusy] = useState(false);
  const [quickAddMsg, setQuickAddMsg] = useState<string | null>(null);

  const { start, end } = useMemo(() => {
    if (viewMode === "week") {
      return weekBoundsContaining(selectedDate);
    }
    return localMonthBounds(year, month);
  }, [viewMode, selectedDate, year, month]);

  const grid = useMemo(() => buildLocalMonthGrid(year, month), [year, month]);
  const weekDays = useMemo(
    () => weekDaysFromStart(weekBoundsContaining(selectedDate).start),
    [selectedDate],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const online = await canReachServer();
      if (online) {
        const res = await fetch(`/api/calendar?start=${start}&end=${end}`, { cache: "no-store" });
        if (res.ok) {
          const json = (await res.json()) as CalendarApiResponse;
          setData(json);
          await putLocalCalendarCache({
            key: `${start}:${end}`,
            start: json.start,
            end: json.end,
            events: json.events,
            countsByDate: json.countsByDate,
            cachedAt: Date.now(),
          });
          return;
        }
      }

      const cached = await getLocalCalendarCache(start, end);
      if (cached) {
        setData({
          start: cached.start,
          end: cached.end,
          events: cached.events,
          countsByDate: cached.countsByDate,
        });
        return;
      }

      const local = await buildLocalCalendar(start, end);
      setData(local);
    } finally {
      setLoading(false);
    }
  }, [start, end]);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredEvents = useMemo(() => {
    if (!data) return [];
    return data.events.filter((e) => filters.has(e.entityType));
  }, [data, filters]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of filteredEvents) {
      const list = map.get(event.date) ?? [];
      list.push(event);
      map.set(event.date, list);
    }
    return map;
  }, [filteredEvents]);

  const selectedEvents = eventsByDate.get(selectedDate) ?? [];

  function shiftPeriod(delta: number) {
    if (viewMode === "week") {
      setSelectedDate(addWeeks(selectedDate, delta));
      return;
    }
    const next = addLocalMonths(year, month, delta);
    setYear(next.year);
    setMonth(next.month);
  }

  function goToday() {
    const now = new Date();
    setYear(now.getFullYear());
    setMonth(now.getMonth() + 1);
    setSelectedDate(todayLocalDateKey());
  }

  function toggleFilter(type: CalendarEntityType) {
    setFilters((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  }

  async function addTaskForDay() {
    const title = taskTitle.trim();
    if (!title) return;
    setQuickAddBusy(true);
    setQuickAddMsg(null);
    try {
      await createTaskOffline({
        title,
        dueDate: selectedDate,
        priority: "medium",
      });
      setTaskTitle("");
      setQuickAddMsg("Task added");
      window.dispatchEvent(new Event("offline-data-refreshed"));
      await load();
    } catch {
      setQuickAddMsg("Could not add task");
    } finally {
      setQuickAddBusy(false);
    }
  }

  async function captureToInboxForDay() {
    const text = inboxText.trim();
    if (!text) return;
    setQuickAddBusy(true);
    setQuickAddMsg(null);
    try {
      const res = await fetch("/api/inbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: `[${selectedDate}] ${text}` }),
      });
      if (!res.ok) throw new Error("Failed to capture");
      setInboxText("");
      setQuickAddMsg("Captured to inbox");
      await load();
    } catch {
      setQuickAddMsg("Could not capture");
    } finally {
      setQuickAddBusy(false);
    }
  }

  const periodLabel =
    viewMode === "week"
      ? `${formatLocalDateKey(weekDays[0]!, { month: "short", day: "numeric" })} – ${formatLocalDateKey(weekDays[6]!, { month: "short", day: "numeric", year: "numeric" })}`
      : new Date(year, month - 1, 1).toLocaleDateString(undefined, {
          month: "long",
          year: "numeric",
        });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftPeriod(-1)}
              className="p-2 rounded-lg border border-border/50 hover:bg-muted/50 transition-colors"
              aria-label={viewMode === "week" ? "Previous week" : "Previous month"}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-lg font-semibold min-w-[12rem] text-center">{periodLabel}</h2>
            <button
              type="button"
              onClick={() => shiftPeriod(1)}
              className="p-2 rounded-lg border border-border/50 hover:bg-muted/50 transition-colors"
              aria-label={viewMode === "week" ? "Next week" : "Next month"}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-border/50 p-0.5">
              {(["month", "week"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={cn(
                    "px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors",
                    viewMode === mode
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {mode}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={goToday}
              className="text-xs px-3 py-1.5 rounded-lg border border-border/50 text-muted-foreground hover:text-foreground transition-colors"
            >
              Today
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(Object.keys(ENTITY_META) as CalendarEntityType[]).map((type) => {
            const meta = ENTITY_META[type];
            const active = filters.has(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => toggleFilter(type)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border transition-colors",
                  active
                    ? "border-border/60 bg-muted/40 text-foreground"
                    : "border-transparent text-muted-foreground/50 line-through",
                )}
              >
                <span className={cn("w-2 h-2 rounded-full", meta.dot, !active && "opacity-30")} />
                {meta.label}
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-border/50 bg-card/30 p-3 relative">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/40 rounded-xl z-10">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          )}

          <div className="grid grid-cols-7 gap-1 mb-1">
            {WEEKDAYS.map((d) => (
              <div key={d} className="text-center text-[10px] font-medium text-muted-foreground py-1">
                {d}
              </div>
            ))}
          </div>

          {viewMode === "month" ? (
            <div className="grid grid-cols-7 gap-1">
              {grid.map((cell, i) => {
                if (!cell.date || cell.day === null) {
                  return <div key={`empty-${i}`} className="aspect-square" />;
                }
                return (
                  <DayCellButton
                    key={cell.date}
                    date={cell.date}
                    day={cell.day}
                    today={today}
                    selectedDate={selectedDate}
                    dayEvents={eventsByDate.get(cell.date) ?? []}
                    onSelect={setSelectedDate}
                  />
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1">
              {weekDays.map((date) => {
                const day = parseInt(date.split("-")[2]!, 10);
                return (
                  <DayCellButton
                    key={date}
                    date={date}
                    day={day}
                    today={today}
                    selectedDate={selectedDate}
                    dayEvents={eventsByDate.get(date) ?? []}
                    onSelect={setSelectedDate}
                    compact
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      <aside className="rounded-xl border border-border/50 bg-card/30 p-4 h-fit lg:sticky lg:top-8 space-y-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1">
            Selected day
          </p>
          <p className="text-lg font-semibold">{formatLocalDateKey(selectedDate)}</p>
        </div>

        <div className="space-y-2 pt-2 border-t border-border/40">
          <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
            <Plus className="w-3 h-3" /> Quick add
          </p>
          <input
            type="text"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="Task title…"
            className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background"
            onKeyDown={(e) => e.key === "Enter" && void addTaskForDay()}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-full"
            disabled={quickAddBusy || !taskTitle.trim()}
            onClick={() => void addTaskForDay()}
          >
            Add task for this day
          </Button>
          <textarea
            value={inboxText}
            onChange={(e) => setInboxText(e.target.value)}
            placeholder="Capture to inbox…"
            rows={2}
            className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background resize-none"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-full"
            disabled={quickAddBusy || !inboxText.trim()}
            onClick={() => void captureToInboxForDay()}
          >
            Capture to inbox
          </Button>
          <Link
            href={`/dashboard/notes/new?template=daily-journal&title=${encodeURIComponent(`Journal ${selectedDate}`)}`}
            className="block text-center text-xs text-primary hover:underline py-1"
          >
            New journal entry for this day
          </Link>
          {quickAddMsg && (
            <p className="text-xs text-muted-foreground text-center">{quickAddMsg}</p>
          )}
        </div>

        {selectedEvents.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing on this day yet.</p>
        ) : (
          <ul className="space-y-2 max-h-[18rem] overflow-y-auto scrollbar-thin">
            {selectedEvents.map((event) => {
              const meta = ENTITY_META[event.entityType];
              const Icon = meta.Icon;
              return (
                <li key={event.id}>
                  <Link
                    href={event.href}
                    className={cn(
                      "block p-3 rounded-lg border border-border/40 hover:border-primary/30 hover:bg-muted/30 transition-colors",
                      event.completed && "opacity-60",
                    )}
                  >
                    <div className="flex items-start gap-2">
                      <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 bg-muted/60">
                        <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium leading-snug line-clamp-2">{event.title}</p>
                        {event.subtitle && (
                          <p className="text-xs text-muted-foreground mt-0.5">{event.subtitle}</p>
                        )}
                        <p className="text-[10px] uppercase tracking-wide text-muted-foreground/70 mt-1">
                          {meta.label}
                        </p>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <p className="text-xs text-muted-foreground pt-3 border-t border-border/40">
          {filteredEvents.length} event{filteredEvents.length !== 1 ? "s" : ""} in this{" "}
          {viewMode === "week" ? "week" : "month"}
        </p>
      </aside>
    </div>
  );
}
