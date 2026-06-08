import type { ChatMessage } from "@/lib/ai/deepseek";

/** ~4 chars per token — used for rough budgeting against a 1M-token model window. */
const CHARS_PER_TOKEN = 4;

/** Client + server limits tuned for a ~1M context model (Deepseek v4). */
export const HARNESS_LIMITS = {
  /** Max write actions the agent may propose in one turn (batch setup). */
  maxProposedActionsPerTurn: 10,
  /** ~50k tokens of chat history — then compress older turns via summarization. */
  summarizeThresholdChars: 50_000 * CHARS_PER_TOKEN,
  /** Recent turns kept verbatim when summarizing. */
  keepRecentMessages: 10,
  /** Recent char budget kept verbatim when summarizing. */
  keepRecentChars: 12_000,
  /** Max prior turns sent to the model (after summarize/trim). */
  maxHistoryMessages: 100,
  /** Char budget for API history after trim (~45k tokens headroom for system + tools). */
  maxHistoryCharsApi: 180_000 * CHARS_PER_TOKEN,
} as const;

export function estimateHistoryChars(
  messages: Pick<ChatMessage, "content">[],
): number {
  return messages.reduce((sum, m) => sum + m.content.length, 0);
}

export function shouldSummarizeHistory(
  messages: Pick<ChatMessage, "content">[],
): boolean {
  return estimateHistoryChars(messages) >= HARNESS_LIMITS.summarizeThresholdChars;
}

export function contextFillRatio(
  messages: Pick<ChatMessage, "content">[],
): number {
  return Math.min(
    1,
    estimateHistoryChars(messages) / HARNESS_LIMITS.summarizeThresholdChars,
  );
}

/** Split into older (to summarize) and recent (keep verbatim). */
export function splitHistoryForSummary(history: ChatMessage[]): {
  older: ChatMessage[];
  recent: ChatMessage[];
} {
  if (history.length === 0) {
    return { older: [], recent: [] };
  }

  const recentByCount = history.slice(-HARNESS_LIMITS.keepRecentMessages);
  let recentChars = estimateHistoryChars(recentByCount);

  const recent: ChatMessage[] = [];
  for (let i = history.length - 1; i >= 0; i--) {
    const msg = history[i]!;
    if (
      recent.length >= HARNESS_LIMITS.keepRecentMessages ||
      (recent.length > 0 &&
        recentChars + msg.content.length > HARNESS_LIMITS.keepRecentChars)
    ) {
      break;
    }
    recent.unshift(msg);
    recentChars += msg.content.length;
  }

  const older = history.slice(0, history.length - recent.length);
  return { older, recent };
}

/** Trim oldest turns first while keeping the most recent within budget. */
export function trimHistoryForApi(history: ChatMessage[]): ChatMessage[] {
  const recent = history.slice(-HARNESS_LIMITS.maxHistoryMessages);
  let chars = estimateHistoryChars(recent);
  if (chars <= HARNESS_LIMITS.maxHistoryCharsApi) return recent;

  const trimmed: ChatMessage[] = [];
  for (let i = recent.length - 1; i >= 0; i--) {
    const msg = recent[i]!;
    if (
      trimmed.length > 0 &&
      estimateHistoryChars(trimmed) + msg.content.length >
        HARNESS_LIMITS.maxHistoryCharsApi
    ) {
      break;
    }
    trimmed.unshift(msg);
  }
  return trimmed;
}
