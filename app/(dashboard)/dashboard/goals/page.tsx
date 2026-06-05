import Link from "next/link";
import { Plus, Target } from "lucide-react";
import GoalCard from "@/components/goals/goal-card";
import { listGoals } from "@/lib/goals";

export default async function GoalsPage() {
  const goals = await listGoals();
  const active = goals.filter((g) => g.status === "active");

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Target className="w-5 h-5 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Goals</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Track milestones and connect habits to outcomes
          </p>
        </div>
        <Link
          href="/dashboard/goals/new"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="w-4 h-4" />
          New Goal
        </Link>
      </div>

      {active.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-dashed border-border/60">
          <Target className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground mb-4">No active goals yet</p>
          <Link
            href="/dashboard/goals/new"
            className="text-sm text-primary hover:underline"
          >
            Create your first goal
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {active.map((goal) => (
            <GoalCard key={goal.slug} goal={goal} />
          ))}
        </div>
      )}
    </div>
  );
}
