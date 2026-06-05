/**
 * Rolling token usage counters for cost estimation (resets on process restart).
 */

import { getDeepseekChatModel } from "@/lib/ai/deepseek";

export type TokenUsageSnapshot = {
  inputTokens: number;
  outputTokens: number;
  cacheHitTokens: number;
  cacheMissTokens: number;
  requestCount: number;
};

export type UsageReport = {
  snapshot: TokenUsageSnapshot;
  model: string;
  sessionStartedAt: string;
  sessionUptimeHours: number;
  /** Projected 30-day totals from current session rate */
  projectedMonthly: {
    inputTokens: number;
    outputTokens: number;
    costUsd: { low: number; high: number; mid: number };
  };
  /** Cost of tokens consumed this session */
  sessionCostUsd: { low: number; high: number; mid: number };
};

const sessionStartedAt = Date.now();

const totals: TokenUsageSnapshot = {
  inputTokens: 0,
  outputTokens: 0,
  cacheHitTokens: 0,
  cacheMissTokens: 0,
  requestCount: 0,
};

export function recordTokenUsage(usage?: {
  prompt_tokens?: number;
  completion_tokens?: number;
  prompt_cache_hit_tokens?: number;
  prompt_cache_miss_tokens?: number;
}): void {
  if (!usage) return;
  totals.requestCount += 1;
  totals.inputTokens += usage.prompt_tokens ?? 0;
  totals.outputTokens += usage.completion_tokens ?? 0;
  totals.cacheHitTokens += usage.prompt_cache_hit_tokens ?? 0;
  totals.cacheMissTokens += usage.prompt_cache_miss_tokens ?? 0;
}

export function getTokenUsage(): TokenUsageSnapshot {
  return { ...totals };
}

function costFromTokens(input: number, output: number, cacheHit: number, cacheMiss: number) {
  const hit = cacheHit > 0 ? cacheHit : Math.round(input * 0.5);
  const miss = cacheMiss > 0 ? cacheMiss : input - hit;
  const low =
    (hit / 1_000_000) * 0.0028 + (miss / 1_000_000) * 0.14 + (output / 1_000_000) * 0.28;
  const high = (input / 1_000_000) * 0.14 + (output / 1_000_000) * 0.28;
  return { low, high, mid: (low + high) / 2 };
}

export function estimateMonthlyCostUsd(
  daily: { input: number; output: number; cacheHit?: number; cacheMiss?: number },
  days = 30,
): { low: number; high: number; mid: number } {
  const inputMiss = (daily.cacheMiss ?? daily.input * 0.4) * days;
  const inputHit = (daily.cacheHit ?? daily.input * 0.6) * days;
  const output = daily.output * days;

  const low =
    (inputHit / 1_000_000) * 0.0028 +
    (inputMiss / 1_000_000) * 0.14 +
    (output / 1_000_000) * 0.28;
  const high =
    ((daily.input * days) / 1_000_000) * 0.14 +
    (output / 1_000_000) * 0.28;
  return { low, high, mid: (low + high) / 2 };
}

export function getUsageReport(): UsageReport {
  const snapshot = getTokenUsage();
  const uptimeHours = Math.max((Date.now() - sessionStartedAt) / (1000 * 60 * 60), 0.05);
  const sessionCostUsd = costFromTokens(
    snapshot.inputTokens,
    snapshot.outputTokens,
    snapshot.cacheHitTokens,
    snapshot.cacheMissTokens,
  );

  const hoursPerMonth = 24 * 30;
  const rate = uptimeHours > 0 ? hoursPerMonth / uptimeHours : 0;
  const projectedInput = Math.round(snapshot.inputTokens * rate);
  const projectedOutput = Math.round(snapshot.outputTokens * rate);
  const projectedHit = Math.round(snapshot.cacheHitTokens * rate);
  const projectedMiss = Math.round(snapshot.cacheMissTokens * rate);

  const projectedCost = costFromTokens(
    projectedInput,
    projectedOutput,
    projectedHit,
    projectedMiss,
  );

  return {
    snapshot,
    model: getDeepseekChatModel(),
    sessionStartedAt: new Date(sessionStartedAt).toISOString(),
    sessionUptimeHours: Math.round(uptimeHours * 10) / 10,
    projectedMonthly: {
      inputTokens: projectedInput,
      outputTokens: projectedOutput,
      costUsd: projectedCost,
    },
    sessionCostUsd,
  };
}

export function formatTokenCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function formatUsd(n: number): string {
  if (n < 0.01) return "<$0.01";
  if (n < 1) return `$${n.toFixed(2)}`;
  return `$${n.toFixed(2)}`;
}
