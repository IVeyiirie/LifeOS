"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  FileText,
  Target,
  CheckSquare,
  BrainCircuit,
  TrendingUp,
} from "lucide-react";
import GlassPanel from "@/components/layout/glass-panel";
import type { InsightsData } from "@/lib/insights";

export default function InsightsDashboard() {
  const [data, setData] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/insights")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="animate-pulse h-64 glass-panel" />;
  }

  if (!data) return null;

  const maxActivity = Math.max(
    ...data.weeklyActivity.map((d) => d.habits + d.notes),
    1,
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Activity}
          label="Habits today"
          value={`${data.habits.loggedToday}/${data.habits.total}`}
          sub={data.habits.topStreak ? `Best: ${data.habits.topStreak.title} (${data.habits.topStreak.current}d)` : undefined}
          href="/dashboard/habits"
        />
        <StatCard
          icon={FileText}
          label="Notes this week"
          value={String(data.notes.thisWeek)}
          sub={`${data.notes.total} total`}
          href="/dashboard/notes"
        />
        <StatCard
          icon={Target}
          label="Goals progress"
          value={`${data.goals.avgProgress}%`}
          sub={`${data.goals.active} active`}
          href="/dashboard/goals"
        />
        <StatCard
          icon={CheckSquare}
          label="Tasks done"
          value={`${data.tasks.completionRate}%`}
          sub={`${data.tasks.pending} pending`}
          href="/dashboard/tasks"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <GlassPanel>
          <h2 className="font-semibold text-sm mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            7-day activity
          </h2>
          <div className="flex items-end gap-2 h-32">
            {data.weeklyActivity.map((d) => {
              const total = d.habits + d.notes;
              const height = (total / maxActivity) * 100;
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex flex-col justify-end h-24 gap-0.5">
                    <div
                      className="w-full rounded-t bg-primary/60"
                      style={{ height: `${(d.notes / maxActivity) * 100}%`, minHeight: d.notes ? 4 : 0 }}
                      title={`${d.notes} notes`}
                    />
                    <div
                      className="w-full rounded-t bg-success/60"
                      style={{ height: `${(d.habits / maxActivity) * 100}%`, minHeight: d.habits ? 4 : 0 }}
                      title={`${d.habits} habits`}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(d.date).toLocaleDateString(undefined, { weekday: "short" })}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex gap-4 mt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-primary/60" /> Notes</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-success/60" /> Habits</span>
          </div>
        </GlassPanel>

        <GlassPanel>
          <h2 className="font-semibold text-sm mb-4">Mood trend (14d)</h2>
          {data.mood.trend.length === 0 ? (
            <p className="text-sm text-muted-foreground">Log moods with habits to see trends.</p>
          ) : (
            <>
              <p className="text-2xl font-bold mb-4">
                {data.mood.average}
                <span className="text-sm font-normal text-muted-foreground"> / 10 avg</span>
              </p>
              <div className="flex items-end gap-1 h-20">
                {data.mood.trend.map((p) => (
                  <div
                    key={p.date}
                    className="flex-1 bg-primary/40 rounded-t"
                    style={{ height: `${(p.mood / 10) * 100}%` }}
                    title={`${p.date}: ${p.mood}`}
                  />
                ))}
              </div>
            </>
          )}
        </GlassPanel>
      </div>

      {data.flashcards.due > 0 && (
        <GlassPanel className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrainCircuit className="w-5 h-5 text-warning" />
            <span className="text-sm font-medium">{data.flashcards.due} flashcards due for review</span>
          </div>
          <Link href="/dashboard/flashcards/review" className="text-sm text-primary hover:underline">
            Start review
          </Link>
        </GlassPanel>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub?: string;
  href: string;
}) {
  return (
    <Link href={href} className="glass-panel glass-panel-hover block">
      <Icon className="w-5 h-5 text-primary mb-2" />
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
      {sub && <p className="text-[10px] text-muted-foreground/70 mt-1">{sub}</p>}
    </Link>
  );
}
