"use client";

import { RotateCcw, TrendingUp, Clock } from "lucide-react";
import type { Grade } from "./srs-review-card";

export interface SessionStats {
  total: number;
  reviewed: number;
  grades: Record<Grade, number>;
  averageGrade: number;
  startTime: number;
}

interface SRSSessionStatsProps {
  stats: SessionStats;
  onFinish: () => void;
  onRestart: () => void;
}

export default function SRSSessionStats({ stats, onFinish, onRestart }: SRSSessionStatsProps) {
  const accuracy = stats.reviewed > 0
    ? Math.round((Object.entries(stats.grades).filter(([g]) => parseInt(g) >= 3).reduce((s, [, c]) => s + c, 0) / stats.reviewed) * 100)
    : 0;

  const duration = Math.round((Date.now() - stats.startTime) / 60);
  const minutes = Math.max(1, duration);

  const gradeLabels: Record<number, string> = { 0: "Blackout", 1: "Forgot", 2: "Hard", 3: "Good", 4: "Easy", 5: "Perfect" };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-bold">Session Complete</h2>
        <p className="text-sm text-muted-foreground mt-1">
          You reviewed {stats.reviewed} cards in {minutes} min
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border/50 p-4 text-center">
          <p className="text-2xl font-bold">{stats.reviewed}</p>
          <p className="text-xs text-muted-foreground mt-1">Reviewed</p>
        </div>
        <div className="rounded-xl border border-border/50 p-4 text-center">
          <p className="text-2xl font-bold text-green-500">{accuracy}%</p>
          <p className="text-xs text-muted-foreground mt-1">Accuracy</p>
        </div>
        <div className="rounded-xl border border-border/50 p-4 text-center">
          <p className="text-2xl font-bold">{minutes}</p>
          <p className="text-xs text-muted-foreground mt-1">Minutes</p>
        </div>
        <div className="rounded-xl border border-border/50 p-4 text-center">
          <p className="text-2xl font-bold">{stats.averageGrade.toFixed(1)}</p>
          <p className="text-xs text-muted-foreground mt-1">Avg Grade</p>
        </div>
      </div>

      {/* Grade breakdown */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Grade Breakdown</p>
        {Object.entries(gradeLabels).map(([grade, label]) => {
          const count = stats.grades[parseInt(grade) as Grade] ?? 0;
          const pct = stats.reviewed > 0 ? (count / stats.reviewed) * 100 : 0;
          return (
            <div key={grade} className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground w-16 shrink-0">{label}</span>
              <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary/60 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-xs font-medium w-8 text-right">{count}</span>
            </div>
          );
        })}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={onRestart}
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-border/50 hover:bg-muted/60 transition-colors text-sm font-medium"
        >
          <RotateCcw className="w-4 h-4" />
          Review Again
        </button>
        <button
          onClick={onFinish}
          className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-sm font-medium"
        >
          Finish
        </button>
      </div>
    </div>
  );
}
