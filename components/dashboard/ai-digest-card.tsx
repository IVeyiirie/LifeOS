"use client";

import { useEffect, useState, useCallback } from "react";
import { Sparkles, RefreshCw } from "lucide-react";
import type { DigestData, DigestPeriod } from "@/lib/ai/digest";

export default function AIDigestCard() {
  const [period, setPeriod] = useState<DigestPeriod>("daily");
  const [data, setData] = useState<DigestData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDigest = useCallback(async (p: DigestPeriod) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/ai/digest?period=${p}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      const json: DigestData = await res.json();
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load digest");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDigest(period);
  }, [period, fetchDigest]);

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-5 card-hover col-span-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <h2 className="font-semibold">AI Digest</h2>
        </div>
        <div className="flex items-center gap-2">
          {/* Period toggle */}
          <div className="flex items-center bg-muted/50 rounded-lg p-0.5">
            <button
              onClick={() => setPeriod("daily")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                period === "daily"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Daily
            </button>
            <button
              onClick={() => setPeriod("weekly")}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                period === "weekly"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Weekly
            </button>
          </div>
          <button
            onClick={() => fetchDigest(period)}
            disabled={loading}
            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-50"
            title="Regenerate"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Content */}
      {loading && (
        <div className="space-y-3 animate-pulse">
          <div className="h-4 bg-muted rounded w-3/4" />
          <div className="h-4 bg-muted rounded w-1/2" />
          <div className="h-4 bg-muted rounded w-5/6" />
          <div className="h-4 bg-muted rounded w-2/3" />
        </div>
      )}

      {error && (
        <div className="text-sm text-muted-foreground">
          <p className="text-destructive mb-2">Could not generate AI summary.</p>
          {data?.stats && <DigestStats stats={data.stats} />}
        </div>
      )}

      {!loading && !error && data && (
        <div className="space-y-4">
          {/* AI Summary */}
          {data.summary ? (
            <div className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
              {data.summary}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">
              AI summary unavailable. Enable your Deepseek API key to get personalized insights.
            </p>
          )}

          {/* Stats */}
          <DigestStats stats={data.stats} />

          {/* Generated time */}
          <p className="text-xs text-muted-foreground text-right">
            Generated {new Date(data.generatedAt).toLocaleTimeString()}
          </p>
        </div>
      )}
    </div>
  );
}

function DigestStats({ stats }: { stats: DigestData["stats"] }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      <StatBadge label="Habits" value={`${stats.habitsCompleted}/${stats.habitsTotal}`} />
      <StatBadge
        label="Mood"
        value={stats.moodAverage !== null ? `${stats.moodAverage}/10` : "\u2014"}
      />
      <StatBadge
        label="Flashcards"
        value={`${stats.flashcardsDue} due`}
        sub={`${stats.flashcardsTotal} total`}
      />
      <StatBadge label="Decks" value={`${stats.decks}`} />
      <StatBadge label="Notes" value={`${stats.notesCreated}`} sub={`${stats.notesUpdated} updated`} />
      <StatBadge
        label="Top Streak"
        value={getTopStreak(stats.streaks)}
      />
    </div>
  );
}

function StatBadge({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg bg-muted/40 p-3">
      <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
      <p className="text-sm font-semibold">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}

function getTopStreak(streaks: Record<string, { current: number; longest: number; total: number }>): string {
  const entries = Object.entries(streaks);
  if (entries.length === 0) return "\u2014";
  const top = entries.sort(([, a], [, b]) => b.current - a.current)[0]!;
  return top[1].current > 0 ? `${top[1].current}d` : "\u2014";
}
