"use client";

import { useCallback, useRef, useState } from "react";
import GoalHabitLinker from "@/components/goals/goal-habit-linker";
import { SaveIndicator } from "@/components/ui/save-indicator";
import { useDebouncedSave } from "@/hooks/use-debounced-save";
import type { Goal } from "@/lib/goals/schemas";
import { computeProgress } from "@/lib/goals/progress";

interface GoalDetailClientProps {
  goal: Goal;
}

export function GoalDetailClient({ goal: initial }: GoalDetailClientProps) {
  const [goal, setGoal] = useState(initial);
  const goalRef = useRef(goal);
  goalRef.current = goal;
  const progress = computeProgress(goal);

  const persist = useCallback(
    async (patch: Partial<Goal>) => {
      const res = await fetch(`/api/goals/${goalRef.current.slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) return false;
      const data = await res.json();
      setGoal(data.goal);
      return true;
    },
    [],
  );

  const { status, schedule } = useDebouncedSave(async () => {
    const g = goalRef.current;
    if (!g.title.trim()) return false;
    return persist({
      title: g.title.trim(),
      description: g.description,
      targetDate: g.targetDate,
    });
  });

  function updateField<K extends keyof Goal>(key: K, value: Goal[K]) {
    setGoal((g) => ({ ...g, [key]: value }));
    schedule();
  }

  async function toggleMilestone(id: string) {
    const milestones = goal.milestones.map((m) =>
      m.id === id ? { ...m, completed: !m.completed } : m,
    );
    const allDone = milestones.length > 0 && milestones.every((m) => m.completed);
    const ok = await persist({
      milestones,
      status: allDone ? "completed" : "active",
    });
    if (!ok) return;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="text-3xl shrink-0">{goal.icon}</span>
          <input
            value={goal.title}
            onChange={(e) => updateField("title", e.target.value)}
            className="text-2xl font-bold bg-transparent border-none outline-none flex-1 min-w-0 focus:ring-0"
            aria-label="Goal title"
          />
        </div>
        <SaveIndicator status={status} />
      </div>

      <textarea
        value={goal.description}
        onChange={(e) => updateField("description", e.target.value)}
        placeholder="Description (optional)"
        rows={3}
        className="w-full px-3 py-2 rounded-lg border border-border/50 bg-background/50 text-sm text-muted-foreground resize-y min-h-[4rem]"
      />

      <div>
        <label className="text-xs font-medium text-muted-foreground block mb-1.5">
          Target date
        </label>
        <input
          type="date"
          value={goal.targetDate ?? ""}
          onChange={(e) => updateField("targetDate", e.target.value || undefined)}
          className="px-3 py-2 rounded-lg border border-border/50 bg-background/50 text-sm"
        />
      </div>

      <div className="glass-panel p-4">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="font-medium">Progress</span>
          <span className="text-muted-foreground">{progress}%</span>
        </div>
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${progress}%`, backgroundColor: goal.color }}
          />
        </div>
      </div>

      <div className="glass-panel p-4">
        <GoalHabitLinker
          goalSlug={goal.slug}
          linkedHabits={goal.linkedHabits}
          onUpdate={(linkedHabits) => setGoal((g) => ({ ...g, linkedHabits }))}
        />
      </div>

      {goal.milestones.length > 0 && (
        <div className="glass-panel p-4 space-y-2">
          <h2 className="font-semibold text-sm">Milestones</h2>
          {goal.milestones.map((m) => (
            <label
              key={m.id}
              className="flex items-center gap-3 p-3 rounded-lg border border-border/40 cursor-pointer hover:bg-muted/30"
            >
              <input
                type="checkbox"
                checked={m.completed}
                onChange={() => toggleMilestone(m.id)}
                className="rounded"
              />
              <span className={m.completed ? "line-through text-muted-foreground" : ""}>
                {m.title}
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
