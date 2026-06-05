import { chatComplete } from "@/lib/ai/deepseek";
import type { ChatMessage } from "@/lib/ai/deepseek";
import {
  shouldSummarizeHistory,
  splitHistoryForSummary,
  trimHistoryForApi,
} from "./limits";

export type PreparedHistory = {
  history: ChatMessage[];
  summarized: boolean;
  summary?: string;
  compressedMessageCount?: number;
};

const SUMMARY_FALLBACK_MAX = 4000;

function formatTranscript(messages: ChatMessage[]): string {
  return messages
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n\n");
}

function truncateTranscript(messages: ChatMessage[], maxChars: number): string {
  const text = formatTranscript(messages);
  if (text.length <= maxChars) return text;
  return `[…earlier turns omitted…]\n\n${text.slice(-maxChars)}`;
}

async function summarizeOlderTurns(older: ChatMessage[]): Promise<string | null> {
  if (older.length === 0) return null;

  const transcript = truncateTranscript(older, 120_000);

  const summary = await chatComplete([
    {
      role: "system",
      content: `You compress a Life OS assistant chat for context management. Produce a dense summary the assistant can use to continue seamlessly.

Include:
- Main topics and user goals discussed
- Decisions, preferences, and facts the user stated
- Tasks/goals/notes/routines mentioned (with slugs or titles if present)
- Open questions or pending proposed actions the user did not resolve
- Anything the user asked to remember

Format: concise markdown bullet sections. Max ~800 words. No filler.`,
    },
    {
      role: "user",
      content: `Summarize this conversation:\n\n${transcript}`,
    },
  ]);

  return summary?.trim() || null;
}

function summaryAsHistory(summary: string): ChatMessage[] {
  return [
    {
      role: "user",
      content: `[Earlier conversation summary — continue with this context]\n\n${summary}`,
    },
    {
      role: "assistant",
      content:
        "Understood — I have the summary of our earlier conversation and will continue from here.",
    },
  ];
}

/** Summarize older turns when over budget; always trim to API limits. */
export async function prepareHarnessHistory(
  history: ChatMessage[],
): Promise<PreparedHistory> {
  if (!shouldSummarizeHistory(history)) {
    return { history: trimHistoryForApi(history), summarized: false };
  }

  const { older, recent } = splitHistoryForSummary(history);
  if (older.length === 0) {
    return { history: trimHistoryForApi(history), summarized: false };
  }

  let summary = await summarizeOlderTurns(older);

  if (!summary) {
    summary =
      formatTranscript(older).slice(-SUMMARY_FALLBACK_MAX) ||
      "Earlier conversation (summary unavailable).";
  }

  const merged = [...summaryAsHistory(summary), ...recent];
  return {
    history: trimHistoryForApi(merged),
    summarized: true,
    summary,
    compressedMessageCount: older.length,
  };
}
