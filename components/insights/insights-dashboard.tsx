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

export default function InsightsDashboard({ data }: { data: InsightsData }) {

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
          <div className="flex items-end gap-2 h-36">
            {data.weeklyActivity.map((d) => {
              const total = d.habits + d.notes;
              const pct = (total / maxActivity) * 100;
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1 h-full justify-end min-w-0">
                  <div
                    className="w-full rounded-lg overflow-hidden flex flex-col-reverse bg-muted/20"
                    style={{ height: `${Math.max(pct, total > 0 ? 8 : 2)}%` }}
                    title={`${d.notes} notes, ${d.habits} habits`}
                  >
                    {d.habits > 0 && (
                      <div className="w-full bg-emerald-500/70" style={{ flex: d.habits }} />
                    )}
                    {d.notes > 0 && (
                      <div className="w-full bg-primary/70" style={{ flex: d.notes }} />
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground truncate w-full text-center">
                    {new Date(d.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "short" })}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex gap-4 mt-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-primary/70" /> Notes
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/70" /> Habits
            </span>
          </div>
        </GlassPanel>

        <GlassPanel>
          <h2 className="font-semibold text-sm mb-4">Mood trend (14d)</h2>
          {data.mood.trend.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Log moods with habits to see trends.
            </p>
          ) : (
            <>
              <p className="text-2xl font-bold mb-4">
                {data.mood.average}
                <span className="text-sm font-normal text-muted-foreground"> / 10 avg</span>
              </p>
              <div className="flex items-end gap-1.5 h-24">
                {data.mood.trend.map((p) => (
                  <div key={p.date} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                    <div
                      className="w-full bg-primary/50 rounded-t-md min-h-[4px]"
                      style={{ height: `${Math.max(8, (p.mood / 10) * 100)}%` }}
                      title={`${p.date}: ${p.mood}/10`}
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </GlassPanel>
      </div>

      {data.flashcards.due > 0 && (
        <GlassPanel className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrainCircuit className="w-5 h-5 text-warning shrink-0" />
            <span className="text-sm font-medium truncate">
              {data.flashcards.due} flashcards due for review
            </span>
          </div>
          <Link href="/dashboard/flashcards/review" className="text-sm text-primary hover:underline shrink-0">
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
    <Link href={href}>
      <GlassPanel hover className="h-full block">
        <Icon className="w-5 h-5 text-primary mb-2" />
        <p className="text-2xl font-bold leading-tight">{value}</p>
        <p className="text-xs text-muted-foreground mt-1">{label}</p>
        {sub && <p className="text-[10px] text-muted-foreground/70 mt-1.5 line-clamp-2">{sub}</p>}
      </GlassPanel>
    </Link>
  );
}
