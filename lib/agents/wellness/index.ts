/**
 * Wellness Coach Agent
 *
 * Analyzes mood-habit correlations and generates personalized
 * recommendations for the user.
 *
 * Runs weekly (or on significant mood changes). Writes insights
 * and recommendations to Hindsight agent memory for cross-agent
 * consumption.
 *
 * Phase 5b — Life OS Agent Runtime
 */

import { registerAgent } from "@/lib/agents/runtime";
import type { AgentContext } from "@/lib/agents/runtime";
import { writeMemory } from "@/lib/agents/memory";
import { chatComplete } from "@/lib/ai/deepseek";
import { getStreaks } from "@/lib/habits/fs";
import type { HabitMoodCorrelation } from "@/lib/habits/correlations";

registerAgent("wellness", async (ctx: AgentContext) => {
  ctx.log("Starting wellness analysis...");

  // ── 1. Fetch mood, correlation, and habit data ──────────────────
  let moodTrend: { date: string; mood: number; count: number }[] = [];
  let correlationData: {
    period: string;
    correlations: HabitMoodCorrelation[];
    overallAverageMood: number;
    summary: string | null;
    generatedAt: string;
  } | null = null;
  let habits: { slug: string; title: string; icon: string; color: string }[] =
    [];
  let streaks: Record<string, { current: number; longest: number; total: number }> = {};

  try {
    const { getAllMoodTrend } = await import("@/lib/habits/moods");
    const { getMoodCorrelations } = await import("@/lib/habits/correlations");
    const { listHabits } = await import("@/lib/habits/fs");

    habits = await listHabits();
    moodTrend = await getAllMoodTrend(14);
    correlationData = await getMoodCorrelations(14);
    streaks = await getStreaks();
  } catch (e: any) {
    ctx.log(`Error loading data: ${e.message}`);
  }

  ctx.log(
    `Found ${moodTrend.length} mood trend points, ${habits.length} habits, ${correlationData?.correlations?.length ?? 0} correlations`,
  );

  // ── 2. Check for insufficient data ──────────────────────────────
  if (moodTrend.length < 3) {
    ctx.log("Not enough mood data for analysis");
    await writeMemory({
      agentId: "wellness",
      type: "observation",
      content:
        "Not enough mood data collected yet. Need at least 3 days of mood entries for analysis.",
      tags: ["wellness", "insufficient-data"],
    });
    return {
      success: true,
      summary: "Insufficient mood data for analysis",
      observations: 1,
    };
  }

  // ── 3. Build summary for AI ─────────────────────────────────────
  const moodSummary = moodTrend
    .map(
      (m: { date: string; mood: number; count: number }) =>
        `Date: ${m.date} | Avg Mood: ${m.mood}/10 | Entries: ${m.count}`,
    )
    .join("\n");

  const habitSummary =
    habits.length > 0
      ? habits
          .map(
            (h: { slug: string; title: string }) =>
              `${h.title} (${h.slug}): ${streaks[h.slug]?.current ?? 0}-day streak, ${streaks[h.slug]?.total ?? 0} total logs`,
          )
          .join("\n")
      : "No habits found";

  const meaningfulCorrelations =
    correlationData?.correlations?.filter(
      (c) => c.correlationStrength !== "insufficient",
    ) ?? [];

  const correlationText =
    meaningfulCorrelations.length > 0
      ? meaningfulCorrelations
          .map(
            (c) =>
              `${c.habit.title}: mood ${c.moodWithHabit ?? "?"}/10 (with) vs ${c.moodWithoutHabit ?? "?"}/10 (without), delta: ${c.moodDelta ?? "?"}, ${c.correlationStrength}, insight: ${c.insight ?? "none"}`,
          )
          .join("\n")
      : "No meaningful correlations found yet";

  const overallMood = correlationData?.overallAverageMood ?? 0;

  const prompt = [
    "You are a wellness coach AI. Analyze this user's mood and habit data and provide insights.",
    "",
    `Overall Average Mood: ${overallMood}/10`,
    "",
    "Mood Trend (last 14 days):",
    moodSummary,
    "",
    "Active Habits & Streaks:",
    habitSummary,
    "",
    "Habit-Mood Correlations:",
    correlationText,
    "",
    "Respond in valid JSON only — no markdown, no extra text:",
    `{
      "trends": "Overall mood trend description (under 100 chars)",
      "correlations": [
        { "habit": "habit name", "impact": "positive|negative|neutral", "detail": "explanation" }
      ],
      "recommendations": ["recommendation 1", "recommendation 2"],
      "insights": ["key insight 1", "key insight 2"],
      "summary": "Weekly wellness summary in 1-2 sentences"
    }`,
  ].join("\n");

  // ── 4. Call Deepseek ────────────────────────────────────────────
  try {
    const responseText = await chatComplete([
      {
        role: "system",
        content:
          "You are a supportive wellness coach. Always respond in valid JSON only, no markdown fences, no extra text.",
      },
      { role: "user", content: prompt },
    ]);

    if (!responseText) {
      ctx.log("Deepseek returned null — falling back to statistical analysis");
      return await fallbackAnalysis(
        ctx,
        moodTrend,
        meaningfulCorrelations,
        overallMood,
      );
    }

    // Parse JSON from response
    let analysis: {
      trends?: string;
      correlations?: { habit: string; impact: string; detail: string }[];
      recommendations?: string[];
      insights?: string[];
      summary?: string;
    };

    try {
      // Handle both raw JSON and markdown-fenced JSON
      const trimmed = responseText.trim();
      const jsonMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
      const jsonStr = jsonMatch
        ? jsonMatch[1]!.trim()
        : trimmed.startsWith("{")
          ? trimmed
          : trimmed.slice(trimmed.indexOf("{"), trimmed.lastIndexOf("}") + 1);
      analysis = JSON.parse(jsonStr);
    } catch {
      ctx.log("Failed to parse Deepseek JSON — using statistical fallback");
      return await fallbackAnalysis(
        ctx,
        moodTrend,
        meaningfulCorrelations,
        overallMood,
      );
    }

    // ── 5. Write observations to memory ───────────────────────────
    let observationCount = 0;

    await writeMemory({
      agentId: "wellness",
      type: "summary",
      content:
        analysis.summary ??
        analysis.trends ??
        "Wellness analysis completed",
      tags: ["wellness", "weekly", "analysis"],
      metadata: {
        moodTrendPoints: moodTrend.length,
        habitsTracked: habits.length,
        overallMood: String(overallMood),
      },
    });
    observationCount++;

    if (analysis.recommendations) {
      for (const rec of analysis.recommendations) {
        await writeMemory({
          agentId: "wellness",
          type: "recommendation",
          content: rec,
          tags: ["wellness", "recommendation"],
        });
        observationCount++;
      }
    }

    if (analysis.insights) {
      for (const insight of analysis.insights) {
        await writeMemory({
          agentId: "wellness",
          type: "insight",
          content: insight,
          tags: ["wellness", "insight"],
        });
        observationCount++;
      }
    }

    if (analysis.correlations) {
      for (const corr of analysis.correlations) {
        await writeMemory({
          agentId: "wellness",
          type: "observation",
          content: `${corr.habit}: ${corr.impact} impact — ${corr.detail}`,
          tags: ["wellness", "correlation", corr.impact],
          metadata: { habit: corr.habit, impact: corr.impact },
        });
        observationCount++;
      }
    }

    ctx.log(
      `Wellness analysis complete: ${observationCount} memories written, ${moodTrend.length} trend points analyzed`,
    );

    return {
      success: true,
      summary:
        analysis.summary ??
        `Analyzed ${moodTrend.length} mood trend days across ${habits.length} habits`,
      observations: observationCount,
    };
  } catch (e: any) {
    ctx.log(`Wellness analysis error: ${e.message}`);

    await writeMemory({
      agentId: "wellness",
      type: "error",
      content: `Wellness analysis failed: ${e.message}`,
    });

    // Attempt fallback
    return await fallbackAnalysis(
      ctx,
      moodTrend,
      meaningfulCorrelations,
      overallMood,
    );
  }
});

/**
 * Fallback analysis that uses statistical data directly when Deepseek
 * is unavailable or returns unparseable results.
 */
async function fallbackAnalysis(
  ctx: AgentContext,
  moodTrend: { date: string; mood: number; count: number }[],
  correlations: HabitMoodCorrelation[],
  overallMood: number,
) {
  ctx.log("Generating statistical fallback analysis");

  let observationCount = 0;

  // Compute simple trend
  const moods = moodTrend.map((m) => m.mood);
  const recentAvg =
    moods.length > 0
      ? moods.reduce((a, b) => a + b, 0) / moods.length
      : 0;

  const trend =
    moods.length >= 2 && moods[moods.length - 1]! > moods[0]!
      ? "improving"
      : moods.length >= 2 && moods[moods.length - 1]! < moods[0]!
        ? "declining"
        : "stable";

  const summary = `Mood ${trend} at ${recentAvg.toFixed(1)}/10 average over ${moodTrend.length} days. ${correlations.length > 0 ? `${correlations.length} habits show meaningful mood correlations.` : "Not enough correlation data yet."}`;

  await writeMemory({
    agentId: "wellness",
    type: "summary",
    content: `Wellness analysis: ${summary}`,
    tags: ["wellness", "weekly", "analysis", "fallback"],
    metadata: {
      moodTrendPoints: moodTrend.length,
      averageMood: String(recentAvg.toFixed(1)),
      trend,
    },
  });
  observationCount++;

  // Write top correlations as insights
  const topCorrelations = correlations
    .sort((a, b) => Math.abs(b.moodDelta ?? 0) - Math.abs(a.moodDelta ?? 0))
    .slice(0, 5);

  for (const corr of topCorrelations) {
    const delta = corr.moodDelta ?? 0;
    const impact = delta > 0 ? "positive" : delta < 0 ? "negative" : "neutral";

    await writeMemory({
      agentId: "wellness",
      type: "observation",
      content: `${corr.habit.title}: ${impact} mood impact (${delta > 0 ? "+" : ""}${delta.toFixed(1)} pts)`,
      tags: ["wellness", "correlation", impact],
      metadata: { habit: corr.habit.title, impact, delta: String(delta) },
    });
    observationCount++;

    // Generate simple recommendation for each impactful habit
    if (Math.abs(delta) >= 0.5) {
      const direction = delta > 0 ? "keep up" : "try reducing";
      await writeMemory({
        agentId: "wellness",
        type: "recommendation",
        content: `${corr.habit.title} correlates with ${impact} mood (${delta.toFixed(1)} pts delta). Consider ${direction} this habit and track how your mood responds.`,
        tags: ["wellness", "recommendation"],
        metadata: { habit: corr.habit.title, delta: String(delta) },
      });
      observationCount++;
    }
  }

  ctx.log(
    `Fallback analysis complete: ${observationCount} memories written`,
  );

  return {
    success: true,
    summary,
    observations: observationCount,
  };
}
