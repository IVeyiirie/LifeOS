"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Brain,
  TrendingUp,
  TrendingDown,
  Minus,
  RefreshCw,
} from "lucide-react";

interface CorrelationDisplay {
  habit: { slug: string; title: string; icon: string; color: string };
  moodWithHabit: number | null;
  moodDelta: number | null;
  sampleSize: number;
  correlationStrength: string;
  insight: string | null;
}

interface Report {
  correlations: CorrelationDisplay[];
  overallAverageMood: number;
  summary: string | null;
}

export default function MoodCorrelationsCard() {
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(30);

  const fetchCorrelations = useCallback(async (d: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/habits/correlations?days=${d}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setReport(data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to load",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCorrelations(days);
  }, [days, fetchCorrelations]);

  const periodLabel =
    days === 7 ? "Week" : days === 30 ? "Month" : `${days} Days`;

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-5 card-hover">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-primary" />
          <h2 className="font-semibold">Habit &harr; Mood</h2>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(parseInt(e.target.value))}
            className="text-xs bg-muted/50 border border-border/50 rounded-lg px-2 py-1 text-muted-foreground"
          >
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
          </select>
          <button
            onClick={() => fetchCorrelations(days)}
            disabled={loading}
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {loading && (
        <div className="space-y-3 animate-pulse">
          <div className="h-4 bg-muted rounded w-3/4" />
          <div className="h-4 bg-muted rounded w-1/2" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-muted/50 rounded-lg" />
          ))}
        </div>
      )}

      {error && (
        <p className="text-sm text-destructive">
          Could not load correlations. Enable Postgres to get
          insights.
        </p>
      )}

      {!loading && !error && report && (
        <div className="space-y-4">
          {/* Overall summary */}
          <div className="flex items-center gap-3 rounded-lg bg-muted/40 p-3">
            <div className="text-2xl font-bold">
              {report.overallAverageMood.toFixed(1)}
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                Average Mood ({periodLabel})
              </p>
              {report.summary && (
                <p className="text-xs text-foreground/80 mt-1">
                  {report.summary}
                </p>
              )}
            </div>
          </div>

          {/* Correlation list */}
          {report.correlations.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              No habit data with mood tracking found for this
              period. Log habits with mood ratings to see
              correlations.
            </p>
          )}

          <div className="space-y-2">
            {report.correlations
              .filter((c) => c.correlationStrength !== "insufficient")
              .slice(0, 5)
              .map((corr) => (
                <div
                  key={corr.habit.slug}
                  className="flex items-start gap-3 rounded-lg border border-border/30 p-3"
                >
                  <span className="text-lg shrink-0">
                    {corr.habit.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium truncate">
                        {corr.habit.title}
                      </p>
                      <div className="flex items-center gap-1 shrink-0">
                        {corr.moodDelta !== null &&
                          corr.moodDelta > 0.3 && (
                            <TrendingUp className="w-3.5 h-3.5 text-green-500" />
                          )}
                        {corr.moodDelta !== null &&
                          corr.moodDelta < -0.3 && (
                            <TrendingDown className="w-3.5 h-3.5 text-red-500" />
                          )}
                        {corr.moodDelta !== null &&
                          Math.abs(corr.moodDelta) <= 0.3 && (
                            <Minus className="w-3.5 h-3.5 text-muted-foreground" />
                          )}
                        <span
                          className={`text-xs font-semibold ${
                            (corr.moodDelta ?? 0) > 0
                              ? "text-green-500"
                              : (corr.moodDelta ?? 0) < 0
                                ? "text-red-500"
                                : "text-muted-foreground"
                          }`}
                        >
                          {corr.moodDelta !== null
                            ? `${corr.moodDelta > 0 ? "+" : ""}${corr.moodDelta.toFixed(1)}`
                            : "\u2014"}
                        </span>
                      </div>
                    </div>
                    {corr.insight && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {corr.insight}
                      </p>
                    )}
                    <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                      {corr.sampleSize} data points &middot;{" "}
                      {corr.correlationStrength}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
