"use client";

import { useState } from "react";
import GoalHabitLinker from "@/components/goals/goal-habit-linker";
import type { Goal } from "@/lib/goals/schemas";
import { computeProgress } from "@/lib/goals/progress";

interface GoalDetailClientProps {
  goal: Goal;
}

export function GoalDetailClient({ goal: initial }: GoalDetailClientProps) {
  const [goal, setGoal] = useState(initial);
  const progress = computeProgress(goal);

  async function toggleMilestone(id: string) {
    const milestones = goal.milestones.map((m) =>
      m.id === id ? { ...m, completed: !m.completed } : m,
    );
    const allDone = milestones.length > 0 && milestones.every((m) => m.completed);
    const res = await fetch(`/api/goals/${goal.slug}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        milestones,
        status: allDone ? "completed" : "active",
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setGoal(data.goal);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <span className="text-3xl">{goal.icon}</span>
          <h1 className="text-2xl font-bold">{goal.title}</h1>
        </div>
        {goal.description && <p className="text-muted-foreground">{goal.description}</p>}
        {goal.targetDate && (
          <p className="text-sm text-muted-foreground mt-2">Target: {goal.targetDate}</p>
        )}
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
