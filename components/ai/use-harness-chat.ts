"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ProposedAction } from "@/components/ai/proposed-actions";
import {
  HARNESS_LIMITS,
  contextFillRatio as computeContextFillRatio,
} from "@/lib/agents/harness/limits";
import {
  buildActionResolutionPrompt,
  buildExplainInsteadPrompt,
  buildQuestionAnswerPrompt,
  formatActionResolutionLabel,
  formatQuestionAnswerLabel,
  type ActionResolutionOutcome,
  type AgentQuestion,
  type ResolvedAgentQuestion,
} from "@/lib/agents/harness/chat-interaction";
import { sanitizeHarnessStreamReply } from "@/lib/agents/harness/stream-sanitize";
import {
  createChatSession,
  deleteChatSession,
  getActiveSessionId,
  loadChatSessions,
  saveChatSessions,
  setActiveSessionId,
  upsertSessionMessages,
  type ChatSession,
} from "@/lib/ai/chat-sessions";

export type ChatMessageKind =
  | "normal"
  | "action_resolution"
  | "question_answer";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  proposedActions?: ProposedAction[];
  agentQuestions?: AgentQuestion[];
  isSummary?: boolean;
  kind?: ChatMessageKind;
}

interface SSEHandlers {
  onToken: (token: string) => void;
  onStatus?: (message: string) => void;
  onProposedActions?: (actions: ProposedAction[]) => void;
  onAgentQuestions?: (questions: AgentQuestion[]) => void;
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
          type?: string;
          token?: string;
          message?: string;
          error?: string;
          proposedActions?: ProposedAction[];
          agentQuestions?: AgentQuestion[];
          sessionSummary?: {
            summary: string;
            compressedMessageCount: number;
          };
        };
        if (parsed.error) throw new Error(parsed.error);
        if (parsed.type === "error" && parsed.error) throw new Error(parsed.error);
        if (parsed.type === "status" && parsed.message) {
          handlers.onStatus?.(parsed.message);
        }
        if (parsed.type === "sessionSummary" && parsed.sessionSummary) {
          handlers.onSessionSummary?.(parsed.sessionSummary);
        }
        if (parsed.sessionSummary && !parsed.type) {
          handlers.onSessionSummary?.(parsed.sessionSummary);
        }
        const token = parsed.type === "token" ? parsed.token : parsed.token;
        if (token) handlers.onToken(token);
        const actions =
          parsed.type === "proposedActions"
            ? parsed.proposedActions
            : parsed.proposedActions;
        if (actions?.length) handlers.onProposedActions?.(actions);
        const questions =
          parsed.type === "agentQuestions"
            ? parsed.agentQuestions
            : parsed.agentQuestions;
        if (questions?.length) handlers.onAgentQuestions?.(questions);
      } catch (e) {
        if (e instanceof SyntaxError) continue;
        throw e;
      }
    }
  }
}

function historyForApi(messages: ChatMessage[]) {
  return messages
    .filter((m) => !m.isSummary)
    .map((m) => ({
      role: m.role,
      content: m.content,
    }));
}

export function useHarnessChat() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionIdState] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [streamStatus, setStreamStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const skipPersistRef = useRef(false);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  useEffect(() => {
    let loaded = loadChatSessions();
    let activeId = getActiveSessionId();

    if (!activeId || !loaded.some((s) => s.id === activeId)) {
      const session = createChatSession();
      loaded = [session, ...loaded];
      activeId = session.id;
      saveChatSessions(loaded);
      setActiveSessionId(activeId);
    }

    const active = loaded.find((s) => s.id === activeId);
    skipPersistRef.current = true;
    setSessions(loaded);
    setActiveSessionIdState(activeId);
    setMessages(active?.messages ?? []);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || !activeSessionId || skipPersistRef.current) {
      skipPersistRef.current = false;
      return;
    }

    setSessions((prev) => {
      const next = upsertSessionMessages(prev, activeSessionId, messages);
      saveChatSessions(next);
      return next;
    });
  }, [messages, activeSessionId, hydrated]);

  const switchSession = useCallback(
    (sessionId: string) => {
      abortRef.current?.abort();
      const session = sessions.find((s) => s.id === sessionId);
      if (!session) return;

      skipPersistRef.current = true;
      setActiveSessionId(sessionId);
      setActiveSessionIdState(sessionId);
      setMessages(session.messages);
      setError(null);
      setSessionNotice(null);
    },
    [sessions],
  );

  const startNewChat = useCallback(
    (notice?: string | null) => {
      abortRef.current?.abort();
      const session = createChatSession();
      const next = [session, ...sessions];
      saveChatSessions(next);
      setActiveSessionId(session.id);
      skipPersistRef.current = true;
      setSessions(next);
      setActiveSessionIdState(session.id);
      setMessages([]);
      setError(null);
      setSessionNotice(notice ?? null);
    },
    [sessions],
  );

  const resetCurrentChat = useCallback(() => {
    abortRef.current?.abort();
    skipPersistRef.current = false;
    setMessages([]);
    setError(null);
    setSessionNotice(null);
  }, []);

  const deleteSession = useCallback(
    (sessionId: string) => {
      abortRef.current?.abort();
      const { sessions: next, nextActiveId } = deleteChatSession(sessions, sessionId);
      saveChatSessions(next);
      setActiveSessionId(nextActiveId!);
      skipPersistRef.current = true;
      setSessions(next);
      setActiveSessionIdState(nextActiveId);
      const active = next.find((s) => s.id === nextActiveId);
      setMessages(active?.messages ?? []);
      setError(null);
      setSessionNotice(null);
    },
    [sessions],
  );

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

  const runAgentTurn = useCallback(
    async (
      apiMessage: string,
      displayMessages: ChatMessage[],
      opts?: { continuation?: boolean },
    ) => {
      setError(null);
      setStreamStatus(null);
      setStreaming(true);

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const historyBase = [...messagesRef.current, ...displayMessages];
      setMessages(historyBase);

      try {
        const res = await fetch("/api/agent/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: apiMessage,
            history: historyForApi(historyBase),
            source: "chat",
            continuation: opts?.continuation ?? false,
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? `Request failed (${res.status})`);
        }

        let assistantContent = "";
        let proposedActions: ProposedAction[] = [];
        let agentQuestions: AgentQuestion[] = [];

        setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

        await consumeHarnessSSE(res, {
          onStatus: (message) => setStreamStatus(message),
          onSessionSummary: applySessionSummary,
          onToken: (token) => {
            assistantContent += token;
            const displayContent = sanitizeHarnessStreamReply(assistantContent);
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === "assistant" && !last.isSummary) {
                next[next.length - 1] = {
                  ...last,
                  content: displayContent,
                  proposedActions,
                  agentQuestions,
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
                next[next.length - 1] = {
                  ...last,
                  proposedActions: actions,
                  agentQuestions,
                };
              }
              return next;
            });
          },
          onAgentQuestions: (questions) => {
            agentQuestions = questions;
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === "assistant" && !last.isSummary) {
                next[next.length - 1] = {
                  ...last,
                  agentQuestions: questions,
                  proposedActions,
                };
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
        setStreamStatus(null);
      }
    },
    [applySessionSummary],
  );

  const sendMessage = useCallback(
    async (
      message: string,
      opts?: { source?: string; history?: ChatMessage[] },
    ) => {
      if (!message.trim() || streaming) return;

      const userMsg: ChatMessage = { role: "user", content: message.trim() };
      await runAgentTurn(message.trim(), [userMsg]);
    },
    [streaming, runAgentTurn],
  );

  const continueAfterActionResolution = useCallback(
    async (outcomes: ActionResolutionOutcome[]) => {
      if (streaming) return;

      const explain = outcomes.find((o) => o.id === "explain");
      const realOutcomes = outcomes.filter((o) => o.id !== "explain");

      const apiMessage = explain
        ? buildExplainInsteadPrompt(explain.description)
        : buildActionResolutionPrompt(realOutcomes);

      const label = explain
        ? "Explained what to change"
        : formatActionResolutionLabel(realOutcomes);

      const displayMsg: ChatMessage = {
        role: "user",
        content: label,
        kind: "action_resolution",
      };

      await runAgentTurn(apiMessage, [displayMsg], { continuation: true });
    },
    [streaming, runAgentTurn],
  );

  const continueAfterQuestionAnswer = useCallback(
    async (questions: AgentQuestion[], answers: ResolvedAgentQuestion[]) => {
      if (streaming) return;

      const apiMessage = buildQuestionAnswerPrompt(questions, answers);
      const displayMsg: ChatMessage = {
        role: "user",
        content: formatQuestionAnswerLabel(questions, answers),
        kind: "question_answer",
      };

      await runAgentTurn(apiMessage, [displayMsg], { continuation: true });
    },
    [streaming, runAgentTurn],
  );

  const clearMessages = useCallback(() => {
    resetCurrentChat();
  }, [resetCurrentChat]);

  return {
    messages,
    sessions,
    activeSessionId,
    streaming,
    streamStatus,
    error,
    sessionNotice,
    contextFillRatio: computeContextFillRatio(messages),
    sendMessage,
    clearMessages,
    startNewChat,
    resetCurrentChat,
    switchSession,
    deleteSession,
    continueAfterActionResolution,
    continueAfterQuestionAnswer,
    setMessages,
  };
}
