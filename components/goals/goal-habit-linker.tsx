"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity } from "lucide-react";

interface Habit {
  slug: string;
  title: string;
  icon: string;
}

interface GoalHabitLinkerProps {
  goalSlug: string;
  linkedHabits: string[];
  onUpdate: (linkedHabits: string[]) => void;
}

export default function GoalHabitLinker({
  goalSlug,
  linkedHabits,
  onUpdate,
}: GoalHabitLinkerProps) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/habits")
      .then((r) => r.json())
      .then((d) => setHabits(d.habits ?? []))
      .catch(() => {});
  }, []);

  async function toggle(habitSlug: string) {
    const next = linkedHabits.includes(habitSlug)
      ? linkedHabits.filter((s) => s !== habitSlug)
      : [...linkedHabits, habitSlug];

    setSaving(true);
    const res = await fetch(`/api/goals/${goalSlug}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ linkedHabits: next }),
    });
    if (res.ok) {
      const data = await res.json();
      onUpdate(data.goal.linkedHabits);
    }
    setSaving(false);
  }

  if (habits.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No habits yet.{" "}
        <Link href="/dashboard/habits/new" className="text-primary hover:underline">
          Create one
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <h2 className="font-semibold text-sm flex items-center gap-2">
        <Activity className="w-4 h-4 text-primary" />
        Linked habits
      </h2>
      <p className="text-xs text-muted-foreground mb-3">
        Habits that contribute to this goal appear in the knowledge graph.
      </p>
      <div className="grid gap-2">
        {habits.map((h) => {
          const linked = linkedHabits.includes(h.slug);
          return (
            <button
              key={h.slug}
              type="button"
              disabled={saving}
              onClick={() => toggle(h.slug)}
              className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                linked
                  ? "border-primary/40 bg-primary/10"
                  : "border-border/40 hover:border-border"
              }`}
            >
              <span>{h.icon}</span>
              <span className="text-sm font-medium flex-1">{h.title}</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${
                  linked ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                {linked ? "Linked" : "Link"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
