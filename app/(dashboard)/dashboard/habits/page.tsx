import Link from "next/link";
import { ArrowLeft, Activity, Plus, Flame, Trophy } from "lucide-react";
import { listHabits, getStreaks, getLog } from "@/lib/habits";
import HabitCard from "@/components/habits/habit-card";
import MoodChart from "@/components/habits/mood-chart";

export default async function HabitsPage() {
  const habits = await listHabits();
  const streaks = await getStreaks();
  const today = new Date().toISOString().split("T")[0]!;
  const todayLogs = await getLog(today);

  // Calculate overall stats
  const totalCompleted = Object.values(streaks).reduce(
    (sum, s) => sum + s.total,
    0,
  );
  const bestStreak = Object.values(streaks).reduce(
    (best, s) => Math.max(best, s.longest),
    0,
  );
  const activeHabits = Object.values(streaks).filter(
    (s) => s.current > 0,
  ).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg hover:bg-muted/60 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-chart-3" />
              <h1 className="text-2xl font-bold tracking-tight">Habits</h1>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Track your daily routines and build streaks
            </p>
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-4 rounded-xl border border-border/50 bg-card/50">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Flame className="w-4 h-4 text-warning" />
            Best Streak
          </div>
          <p className="text-2xl font-bold">{bestStreak}</p>
          <p className="text-xs text-muted-foreground">days</p>
        </div>
        <div className="p-4 rounded-xl border border-border/50 bg-card/50">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Trophy className="w-4 h-4 text-primary" />
            Completed
          </div>
          <p className="text-2xl font-bold">{totalCompleted}</p>
          <p className="text-xs text-muted-foreground">total logs</p>
        </div>
        <div className="p-4 rounded-xl border border-border/50 bg-card/50">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Activity className="w-4 h-4 text-chart-3" />
            Active
          </div>
          <p className="text-2xl font-bold">{activeHabits}</p>
          <p className="text-xs text-muted-foreground">habits today</p>
        </div>
      </div>

      {/* New Habit Button */}
      <div className="flex justify-end">
        <Link
          href="/dashboard/habits/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          New Habit
        </Link>
      </div>

      {/* Mood trend chart */}
      <MoodChart days={30} />

      {/* Habits list */}
      {habits.length === 0 ? (
        <div className="text-center py-20 rounded-xl border border-dashed border-border/60">
          <Activity className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <h2 className="text-lg font-semibold mb-1">No habits yet</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Start tracking your daily routines.
          </p>
          <Link
            href="/dashboard/habits/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20"
          >
            <Plus className="w-4 h-4" />
            Create your first habit
          </Link>
        </div>
      ) : (
        <div className="grid gap-3">
          {habits.map((habit) => (
            <HabitCard
              key={habit.slug}
              habit={habit}
              initialCompleted={todayLogs.some(
                (l) => l.habitSlug === habit.slug && l.completed,
              )}
              streak={streaks[habit.slug]}
            />
          ))}
        </div>
      )}
    </div>
  );
}
