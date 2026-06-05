import { CalendarDays } from "lucide-react";
import CalendarView from "@/components/calendar/calendar-view";

export default function CalendarPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <CalendarDays className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Calendar</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Tasks, goals, habits, notes, flashcards, inbox captures, and routines in one view
        </p>
      </div>

      <CalendarView />
    </div>
  );
}
