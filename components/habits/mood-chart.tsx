"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Smile, Frown, Meh, TrendingUp } from "lucide-react";
import type { MoodTrendPoint } from "@/lib/habits";

interface MoodChartProps {
  habitSlug?: string;
  days?: number;
}

function getMoodColor(mood: number): string {
  if (mood >= 7) return "var(--color-success, #22c55e)";
  if (mood >= 4) return "var(--color-warning, #eab308)";
  return "var(--color-destructive, #ef4444)";
}

function getMoodLabel(mood: number): string {
  if (mood >= 8) return "Great";
  if (mood >= 6) return "Good";
  if (mood >= 4) return "Okay";
  return "Low";
}

function getMoodIcon(mood: number) {
  if (mood >= 6) return <Smile className="w-4 h-4" />;
  if (mood >= 4) return <Meh className="w-4 h-4" />;
  return <Frown className="w-4 h-4" />;
}

export default function MoodChart({
  habitSlug,
  days = 30,
}: MoodChartProps) {
  const [data, setData] = useState<MoodTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMoods = async () => {
      setLoading(true);
      setError(null);
      try {
        const url = habitSlug
          ? `/api/habits/${habitSlug}/moods?days=${days}`
          : `/api/habits/moods?days=${days}`;
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          setData(json.points ?? []);
        } else {
          setError("Failed to load mood data");
        }
      } catch {
        setError("Network error");
      } finally {
        setLoading(false);
      }
    };
    fetchMoods();
  }, [habitSlug, days]);

  if (loading) {
    return (
      <div className="rounded-xl border border-border/50 bg-card/50 p-5 animate-pulse">
        <div className="h-4 w-24 bg-muted rounded mb-4" />
        <div className="h-32 bg-muted rounded" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-border/50 bg-card/50 p-5 text-center text-sm text-muted-foreground">
        {error}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="rounded-xl border border-border/50 bg-card/50 p-5">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-4 h-4 text-chart-3" />
          <h3 className="font-semibold text-sm">Mood Trend</h3>
        </div>
        <p className="text-sm text-muted-foreground text-center py-6">
          No mood data yet. Add a mood rating when logging habits to see trends.
        </p>
      </div>
    );
  }

  // Calculate chart dimensions
  const chartHeight = 140;
  const chartWidth = 100;
  const padding = { top: 10, right: 10, bottom: 20, left: 25 };
  const innerHeight = chartHeight - padding.top - padding.bottom;
  const innerWidth = chartWidth - padding.left - padding.right;

  const minMood = 1;
  const maxMood = 10;
  const yScale = (mood: number) =>
    padding.top + innerHeight - ((mood - minMood) / (maxMood - minMood)) * innerHeight;

  const xScale = (index: number, total: number) =>
    padding.left + (index / (total - 1 || 1)) * innerWidth;

  // Recent stats
  const latestMood = data[data.length - 1]?.mood ?? 0;
  const avgMood =
    data.reduce((sum, p) => sum + p.mood, 0) / data.length;
  const trend =
    data.length >= 2
      ? data[data.length - 1]!.mood - data[0]!.mood
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-border/50 bg-card/50 p-5"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-chart-3" />
          <h3 className="font-semibold text-sm">Mood Trend</h3>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            {getMoodIcon(latestMood)}
            <span style={{ color: getMoodColor(latestMood) }} className="font-medium">
              {latestMood}/10
            </span>
          </span>
          <span>
            Avg {avgMood.toFixed(1)}
          </span>
          {trend !== 0 && (
            <span className={trend > 0 ? "text-success" : "text-destructive"}>
              {trend > 0 ? "+" : ""}
              {trend.toFixed(1)}
            </span>
          )}
        </div>
      </div>

      {/* SVG Chart */}
      <svg
        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
        className="w-full h-auto"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={`Mood trend chart showing mood from 1 to 10 over the last ${days} days. Average mood: ${avgMood.toFixed(1)}`}
      >
        {/* Y-axis grid lines */}
        {[1, 3, 5, 7, 10].map((mood) => (
          <g key={mood}>
            <line
              x1={padding.left}
              y1={yScale(mood)}
              x2={chartWidth - padding.right}
              y2={yScale(mood)}
              stroke="currentColor"
              strokeOpacity={0.1}
              strokeDasharray="2 2"
            />
            <text
              x={padding.left - 3}
              y={yScale(mood) + 3}
              textAnchor="end"
              className="text-[3px] fill-muted-foreground"
            >
              {mood}
            </text>
          </g>
        ))}

        {/* Line path */}
        {data.length >= 2 && (
          <path
            d={data
              .map(
                (point, i) =>
                  `${i === 0 ? "M" : "L"}${xScale(i, data.length)},${yScale(point.mood)}`,
              )
              .join(" ")}
            fill="none"
            stroke="var(--color-primary, #8B5CF6)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Data points */}
        {data.map((point, i) => (
          <g key={point.date}>
            <circle
              cx={xScale(i, data.length)}
              cy={yScale(point.mood)}
              r="1.8"
              fill={getMoodColor(point.mood)}
              stroke="var(--color-card, #1e1e2e)"
              strokeWidth="0.5"
            >
              <title>
                {point.date}: Mood {point.mood}/10
                {point.count > 1 ? ` (${point.count} logs)` : ""}
              </title>
            </circle>
          </g>
        ))}

        {/* X-axis labels (show ~5 dates) */}
        {data.length > 0 &&
          [0, Math.floor(data.length / 4), Math.floor(data.length / 2), Math.floor((3 * data.length) / 4), data.length - 1]
            .filter((i) => i < data.length)
            .map((i) => (
              <text
                key={i}
                x={xScale(i, data.length)}
                y={chartHeight - 3}
                textAnchor="middle"
                className="text-[3px] fill-muted-foreground"
              >
                {data[i]!.date.slice(5)}
              </text>
            ))}
      </svg>

      {/* Color legend */}
      <div className="flex items-center justify-center gap-3 mt-2 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--color-destructive, #ef4444)" }} />
          Low (1-3)
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--color-warning, #eab308)" }} />
          Medium (4-6)
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--color-success, #22c55e)" }} />
          High (7-10)
        </span>
      </div>
    </motion.div>
  );
}
