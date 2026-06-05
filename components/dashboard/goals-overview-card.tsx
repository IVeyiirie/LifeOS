import Link from "next/link";
import { Target, ArrowRight } from "lucide-react";
import { listGoals, computeProgress } from "@/lib/goals";

export default async function GoalsOverviewCard() {
  const goals = await listGoals();
  const active = goals.filter((g) => g.status === "active").slice(0, 3);

  if (active.length === 0) return null;

  return (
    <div className="rounded-2xl glass-panel p-5 card-hover">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-primary" />
          <h2 className="font-semibold text-sm">Active Goals</h2>
        </div>
        <Link
          href="/dashboard/goals"
          className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1"
        >
          View all
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
      <div className="space-y-3">
        {active.map((goal) => {
          const progress = computeProgress(goal);
          return (
            <Link
              key={goal.slug}
              href={`/dashboard/goals/${goal.slug}`}
              className="block group"
            >
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="font-medium group-hover:text-primary transition-colors">
                  {goal.icon} {goal.title}
                </span>
                <span className="text-xs text-muted-foreground">{progress}%</span>
              </div>
              <div className="h-1 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${progress}%`, backgroundColor: goal.color }}
                />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
