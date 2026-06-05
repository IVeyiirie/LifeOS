"use client";

import { useCallback, useRef, useState } from "react";
import type { ProposedAction } from "@/components/ai/proposed-actions";
import {
  HARNESS_LIMITS,
  contextFillRatio as computeContextFillRatio,
} from "@/lib/agents/harness/limits";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  proposedActions?: ProposedAction[];
  isSummary?: boolean;
}

interface SSEHandlers {
  onToken: (token: string) => void;
  onProposedActions?: (actions: ProposedAction[]) => void;
  onSessionSummary?: (data: {
    summary: string;
    compressedMessageCount: number;
  }) => void;
}

async function consumeHarnessSSE(response: Response, handlers: SSEHandlers): Promise<void> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const data = line.slice(6);
      if (data === "[DONE]") return;

      try {
        const parsed = JSON.parse(data) as {
          token?: string;
          error?: string;
          proposedActions?: ProposedAction[];
          sessionSummary?: {
            summary: string;
            compressedMessageCount: number;
          };
        };
        if (parsed.error) throw new Error(parsed.error);
        if (parsed.sessionSummary) {
          handlers.onSessionSummary?.(parsed.sessionSummary);
        }
        if (parsed.token) handlers.onToken(parsed.token);
        if (parsed.proposedActions?.length) {
          handlers.onProposedActions?.(parsed.proposedActions);
        }
      } catch (e) {
        if (e instanceof SyntaxError) continue;
        throw e;
      }
    }
  }
}

export function useHarnessChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const startNewChat = useCallback((notice?: string | null) => {
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
    setSessionNotice(notice ?? null);
  }, []);

  const applySessionSummary = useCallback(
    (data: { summary: string; compressedMessageCount: number }) => {
      setSessionNotice(
        `Summarized ${data.compressedMessageCount} earlier messages (~50k token budget). Recent turns kept verbatim.`,
      );
      setMessages((prev) => {
        const keepCount = Math.min(
          HARNESS_LIMITS.keepRecentMessages + 2,
          prev.length,
        );
        const tail = prev.slice(-keepCount);
        const summaryMsg: ChatMessage = {
          role: "assistant",
          content: `**Earlier conversation summarized** (${data.compressedMessageCount} messages)\n\n${data.summary}`,
          isSummary: true,
        };
        return [summaryMsg, ...tail];
      });
    },
    [],
  );

  const sendMessage = useCallback(
    async (
      message: string,
      opts?: { source?: string; history?: ChatMessage[] },
    ) => {
      if (!message.trim() || streaming) return;

      setError(null);
      const prior = opts?.history ?? messages;
      const historyForApi = prior
        .filter((m) => !m.isSummary)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const userMsg: ChatMessage = { role: "user", content: message.trim() };
      setMessages((prev) => [...prev, userMsg]);
      setStreaming(true);

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/agent/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: message.trim(),
            history: historyForApi,
            source: opts?.source ?? "chat",
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? `Request failed (${res.status})`);
        }

        let assistantContent = "";
        let proposedActions: ProposedAction[] = [];

        setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

        await consumeHarnessSSE(res, {
          onSessionSummary: applySessionSummary,
          onToken: (token) => {
            assistantContent += token;
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === "assistant" && !last.isSummary) {
                next[next.length - 1] = {
                  ...last,
                  content: assistantContent,
                  proposedActions,
                };
              }
              return next;
            });
          },
          onProposedActions: (actions) => {
            proposedActions = actions;
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === "assistant" && !last.isSummary) {
                next[next.length - 1] = { ...last, proposedActions: actions };
              }
              return next;
            });
          },
        });
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        const msg = e instanceof Error ? e.message : "Chat failed";
        setError(msg);
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant" && !last.content) {
            return prev.slice(0, -1);
          }
          return prev;
        });
      } finally {
        setStreaming(false);
      }
    },
    [streaming, messages, applySessionSummary],
  );

  const clearMessages = useCallback(() => {
    startNewChat(null);
  }, [startNewChat]);

  return {
    messages,
    streaming,
    error,
    sessionNotice,
    contextFillRatio: computeContextFillRatio(messages),
    sendMessage,
    clearMessages,
    startNewChat,
    setMessages,
  };
}
