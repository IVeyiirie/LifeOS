"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Sparkles, RefreshCw, Sun, Calendar, Brain, Globe } from "lucide-react";
import type { DailyBriefData } from "@/lib/ai/daily-brief";
import type { DigestData } from "@/lib/ai/digest";

export default function AIDigestCard() {
  const [data, setData] = useState<DailyBriefData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [disabled, setDisabled] = useState(false);

  const fetchBrief = useCallback(async (refresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/ai/brief${refresh ? "?refresh=1" : ""}`);
      const json = (await res.json()) as DailyBriefData & {
        error?: string;
        disabled?: boolean;
        message?: string;
      };

      if (json.disabled) {
        setDisabled(true);
        setData(null);
        return;
      }

      if (!res.ok) {
        throw new Error(json.error ?? `HTTP ${res.status}`);
      }

      setDisabled(false);
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load daily brief");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBrief();
  }, [fetchBrief]);

  if (disabled) {
    return (
      <div className="rounded-xl border border-border/50 bg-card/50 p-5 col-span-full">
        <div className="flex items-center gap-2 mb-2">
          <Sun className="w-4 h-4 text-primary" />
          <h2 className="font-semibold">Daily Brief</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Disabled in{" "}
          <Link href="/dashboard/settings" className="text-primary hover:underline">
            Settings
          </Link>
          . Enable AI Digest to get a proactive morning summary.
        </p>
      </div>
    );
  }

  const phaseLabel =
    data?.phase === "morning"
      ? "Morning brief"
      : data?.phase === "evening"
        ? "Evening brief"
        : "Daily brief";

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-5 card-hover col-span-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sun className="w-4 h-4 text-primary" />
          <div>
            <h2 className="font-semibold">Daily Brief</h2>
            <p className="text-xs text-muted-foreground">{phaseLabel}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void fetchBrief(true)}
          disabled={loading}
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-50"
          title="Refresh brief"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {loading && (
        <div className="space-y-3 animate-pulse">
          <div className="h-4 bg-muted rounded w-3/4" />
          <div className="h-4 bg-muted rounded w-1/2" />
          <div className="h-4 bg-muted rounded w-5/6" />
        </div>
      )}

      {error && (
        <div className="text-sm text-muted-foreground">
          <p className="text-destructive mb-2">Could not generate brief.</p>
          {data?.stats && <DigestStats stats={data.stats} />}
        </div>
      )}

      {!loading && !error && data && (
        <div className="space-y-4">
          {data.summary ? (
            <div className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
              {data.summary}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">
              AI narrative unavailable — set your Deepseek API key in Settings.
            </p>
          )}

          {data.priorities.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                Priorities
              </p>
              <ul className="space-y-1.5">
                {data.priorities.slice(0, 4).map((p) => (
                  <li key={`${p.title}-${p.reason}`} className="text-sm">
                    {p.href ? (
                      <Link href={p.href} className="font-medium hover:text-primary">
                        {p.title}
                      </Link>
                    ) : (
                      <span className="font-medium">{p.title}</span>
                    )}
                    <span className="text-muted-foreground"> — {p.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.schedule.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Today
              </p>
              <ul className="space-y-1 text-sm text-muted-foreground">
                {data.schedule.slice(0, 4).map((s) => (
                  <li key={`${s.type}-${s.title}`}>
                    <span className="text-foreground/80">{s.title}</span>
                    {s.subtitle ? ` · ${s.subtitle}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.memoryInsight && (
            <div className="rounded-lg bg-primary/5 border border-primary/10 p-3 text-sm">
              <p className="text-xs font-medium text-primary mb-1 flex items-center gap-1">
                <Brain className="w-3 h-3" /> Memory insight
              </p>
              <p className="text-foreground/85 leading-relaxed">{data.memoryInsight}</p>
            </div>
          )}

          {data.webHighlights.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1">
                <Globe className="w-3 h-3" /> From the web
              </p>
              <ul className="space-y-1.5 text-sm">
                {data.webHighlights.map((w) => (
                  <li key={w.url}>
                    <a
                      href={w.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline font-medium"
                    >
                      {w.title}
                    </a>
                    {w.snippet && (
                      <p className="text-xs text-muted-foreground line-clamp-2">{w.snippet}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <DigestStats stats={data.stats} />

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
      <StatBadge label="Top Streak" value={getTopStreak(stats.streaks)} />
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
