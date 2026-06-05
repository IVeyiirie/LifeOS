"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Play, Check, ChevronRight, Sun, Moon } from "lucide-react";
import type { Routine, RoutineStep } from "@/lib/routines/schemas";

function stepLabel(step: RoutineStep): string {
  switch (step.type) {
    case "habit":
      return `Log habit: ${step.habitSlug}`;
    case "task":
      return step.title ?? "Complete a task";
    case "journal":
      return "Write journal entry";
    case "review":
      return step.subtype === "flashcards" ? "Review flashcards" : "Daily review";
    case "link":
      return step.label;
    default:
      return "Step";
  }
}

function stepHref(step: RoutineStep): string {
  switch (step.type) {
    case "habit":
      return "/dashboard/habits";
    case "journal": {
      const today = new Date().toISOString().split("T")[0];
      return `/dashboard/notes/new?template=${step.templateId ?? "daily-journal"}&title=Journal ${today}`;
    }
    case "review":
      return step.subtype === "flashcards"
        ? "/dashboard/flashcards/review"
        : "/dashboard/review";
    case "link":
      return step.href;
    default:
      return "/dashboard/tasks";
  }
}

export default function RoutineRunner() {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    fetch("/api/routines")
      .then((r) => r.json())
      .then((d) => setRoutines(d.routines ?? []));
  }, []);

  const active = routines.find((r) => r.id === activeId);

  function start(id: string) {
    setActiveId(id);
    setStepIndex(0);
  }

  function finishRoutine() {
    if (active) {
      fetch(`/api/day-engine/routines/${active.id}/complete`, { method: "POST" }).catch(() => {});
    }
    setActiveId(null);
    setStepIndex(0);
  }

  function nextStep() {
    if (!active) return;
    if (stepIndex < active.steps.length - 1) {
      setStepIndex((i) => i + 1);
    } else {
      finishRoutine();
    }
  }

  if (active) {
    const step = active.steps[stepIndex];
    if (!step) {
      return (
        <div className="glass-panel p-8 text-center">
          <Check className="w-12 h-12 text-success mx-auto mb-3" />
          <p className="font-semibold">Routine complete!</p>
          <button onClick={finishRoutine} className="mt-4 text-sm text-primary">
            Done
          </button>
        </div>
      );
    }

    return (
      <div className="glass-panel p-6 space-y-6">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider">
            {active.icon} {active.name} — Step {stepIndex + 1}/{active.steps.length}
          </p>
          <h2 className="text-xl font-bold mt-1">{stepLabel(step)}</h2>
        </div>
        <div className="flex gap-3">
          <Link
            href={stepHref(step)}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary text-primary-foreground font-medium"
          >
            Go <ChevronRight className="w-4 h-4" />
          </Link>
          <button
            onClick={nextStep}
            className="px-4 py-3 rounded-xl border border-border/50 hover:bg-muted/30 text-sm font-medium"
          >
            {stepIndex < active.steps.length - 1 ? "Skip" : "Finish"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {routines.map((routine) => (
        <div key={routine.id} className="glass-panel glass-panel-hover p-5">
          <div className="flex items-start justify-between mb-3">
            <div>
              <span className="text-2xl">{routine.icon}</span>
              <h3 className="font-semibold mt-1">{routine.name}</h3>
              <p className="text-xs text-muted-foreground capitalize">{routine.schedule}</p>
            </div>
            {routine.schedule === "morning" ? (
              <Sun className="w-5 h-5 text-warning" />
            ) : routine.schedule === "evening" ? (
              <Moon className="w-5 h-5 text-info" />
            ) : null}
          </div>
          <p className="text-sm text-muted-foreground mb-4">
            {routine.steps.length} step{routine.steps.length !== 1 ? "s" : ""}
          </p>
          <button
            onClick={() => start(routine.id)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
          >
            <Play className="w-4 h-4" />
            Start routine
          </button>
        </div>
      ))}
    </div>
  );
}
