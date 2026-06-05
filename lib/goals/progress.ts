import type { Goal } from "./schemas";

export function computeProgress(goal: Goal): number {
  if (goal.milestones.length === 0) {
    return goal.status === "completed" ? 100 : 0;
  }
  const done = goal.milestones.filter((m) => m.completed).length;
  return Math.round((done / goal.milestones.length) * 100);
}
