"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Bot,
  ChevronDown,
  Loader2,
  MessageSquarePlus,
  RotateCcw,
  Send,
  Trash2,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHarnessChat } from "@/components/ai/use-harness-chat";
import { ProposedActions } from "@/components/ai/proposed-actions";
import { AgentQuestions } from "@/components/ai/agent-questions";
import {
  AGENT_PERSONAS,
  type AgentPersonaId,
} from "@/lib/agents/harness/personas";
import {
  filterCommandSuggestions,
  type CommandSuggestion,
} from "@/lib/agents/harness/chat-commands";

interface ChatInterfaceProps {
  initialPrompt?: string;
  source?: string;
  compact?: boolean;
}

export default function ChatInterface({
  initialPrompt,
  source = "chat",
  compact = false,
}: ChatInterfaceProps) {
  const {
    messages,
    sessions,
    activeSessionId,
    streaming,
    streamStatus,
    error,
    sessionNotice,
    contextFillRatio,
    sendMessage,
    startNewChat,
    resetCurrentChat,
    switchSession,
    deleteSession,
    continueAfterActionResolution,
    continueAfterQuestionAnswer,
  } = useHarnessChat();
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState<CommandSuggestion[]>([]);
  const [refSuggestions, setRefSuggestions] = useState<CommandSuggestion[]>([]);
  const [personaId, setPersonaId] = useState<AgentPersonaId>("default");
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const bootstrapped = useRef(false);
  const sessionsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/harness/chat-suggestions")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.references)) setRefSuggestions(data.references);
      })
      .catch(() => {});
  }, []);

  const updateSuggestions = useCallback(
    (value: string) => {
      setSuggestions(filterCommandSuggestions(value, refSuggestions));
    },
    [refSuggestions],
  );

  function applySuggestion(s: CommandSuggestion) {
    const match = input.match(/(?:^|\s)([/#@][^\s]*)$/);
    if (match) {
      const prefix = input.slice(0, input.length - match[1]!.length);
      setInput(prefix + s.insert);
    } else {
      setInput((prev) => prev + s.insert);
    }
    setSuggestions([]);
    inputRef.current?.focus();
  }

  function handleInputChange(value: string) {
    setInput(value);
    updateSuggestions(value);
  }

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.agentPersona) setPersonaId(data.agentPersona);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (initialPrompt && !bootstrapped.current && messages.length === 0) {
      bootstrapped.current = true;
      sendMessage(initialPrompt, { source });
    }
  }, [initialPrompt, messages.length, sendMessage, source]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (sessionsRef.current && !sessionsRef.current.contains(e.target as Node)) {
        setSessionsOpen(false);
      }
    }
    if (sessionsOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [sessionsOpen]);

  async function handlePersonaChange(id: AgentPersonaId) {
    setPersonaId(id);
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentPersona: id }),
      });
    } catch {
      // ignore
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const message = input.trim();
    if (!message) return;
    setInput("");
    setSuggestions([]);
    await sendMessage(message, { source, history: messages });
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  const heightClass = compact
    ? "h-[min(420px,calc(100vh-8rem))]"
    : "h-[calc(100vh-12rem)]";

  const sortedSessions = [...sessions].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );

  return (
    <div
      className={`flex flex-col ${heightClass} rounded-xl border border-border/50 bg-card/30 overflow-hidden`}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/40 gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Bot className="w-5 h-5 text-primary shrink-0" />
          <span className="font-medium truncate">Life OS Assistant</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {messages.length > 0 && contextFillRatio >= 0.75 && (
            <span
              className="hidden sm:inline text-[10px] text-muted-foreground"
              title="Near ~50k tokens — older messages will be summarized automatically"
            >
              {contextFillRatio >= 0.95 ? "Summarizing soon" : "Context"}
            </span>
          )}

          <select
            value={personaId}
            onChange={(e) => handlePersonaChange(e.target.value as AgentPersonaId)}
            className="hidden sm:block text-xs rounded-md border border-border/50 bg-background px-2 py-1 max-w-[7rem] truncate"
            title="Agent persona"
          >
            {AGENT_PERSONAS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          <div className="relative" ref={sessionsRef}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSessionsOpen((o) => !o)}
              title="Chat sessions"
            >
              <ChevronDown className="w-4 h-4" />
              {!compact && (
                <span className="ml-1 hidden sm:inline max-w-[6rem] truncate text-xs">
                  {sortedSessions.find((s) => s.id === activeSessionId)?.title ?? "Chats"}
                </span>
              )}
            </Button>
            {sessionsOpen && (
              <div className="absolute right-0 top-full mt-1 z-20 w-64 max-h-64 overflow-y-auto rounded-lg border border-border/50 bg-card shadow-lg">
                {sortedSessions.map((session) => (
                  <div
                    key={session.id}
                    className={`flex items-center gap-1 px-2 py-1.5 text-xs hover:bg-muted/50 ${
                      session.id === activeSessionId ? "bg-primary/10" : ""
                    }`}
                  >
                    <button
                      type="button"
                      className="flex-1 text-left truncate py-0.5"
                      onClick={() => {
                        switchSession(session.id);
                        setSessionsOpen(false);
                      }}
                    >
                      {session.title}
                    </button>
                    <button
                      type="button"
                      className="p-1 rounded text-muted-foreground hover:text-destructive"
                      title="Delete chat"
                      onClick={() => deleteSession(session.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => resetCurrentChat()}
              title="Reset current chat"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => startNewChat(null)}
            title="Start a new chat"
          >
            <MessageSquarePlus className="w-4 h-4" />
            {!compact && <span className="ml-1.5 hidden sm:inline">New</span>}
          </Button>
        </div>
      </div>

      {sessionNotice && (
        <div className="px-4 py-2 text-xs text-muted-foreground bg-primary/5 border-b border-primary/10">
          {sessionNotice}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <Bot className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">
              Ask about your day, notes, goals, or habits. I&apos;ll propose changes for your approval.
            </p>
            <p className="text-xs mt-2">
              Try <code className="text-[10px]">/search</code>,{" "}
              <code className="text-[10px]">#goals</code>, or{" "}
              <code className="text-[10px]">@note-slug</code> · Persona:{" "}
              <select
                value={personaId}
                onChange={(e) => handlePersonaChange(e.target.value as AgentPersonaId)}
                className="text-xs rounded border border-border/50 bg-background px-1.5 py-0.5"
              >
                {AGENT_PERSONAS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              {" · "}
              <Link href="/dashboard/settings" className="text-primary hover:underline">
                Customize
              </Link>
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-primary" />
              </div>
            )}
            {msg.role === "user" && msg.kind && msg.kind !== "normal" ? (
              <div className="max-w-[85%] rounded-full px-3 py-1.5 text-xs text-muted-foreground bg-muted/40 border border-border/40">
                {msg.content}
              </div>
            ) : (
              <div
                className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : msg.isSummary
                      ? "bg-primary/10 border border-primary/20 text-foreground/90"
                      : "bg-muted/60"
                }`}
              >
                {msg.content || (streaming && i === messages.length - 1 ? "…" : "")}
                {msg.role === "assistant" && msg.proposedActions && (
                  <ProposedActions
                    actions={msg.proposedActions}
                    disabled={streaming || i !== messages.length - 1}
                    onComplete={continueAfterActionResolution}
                  />
                )}
                {msg.role === "assistant" && msg.agentQuestions && (
                  <AgentQuestions
                    questions={msg.agentQuestions}
                    disabled={streaming || i !== messages.length - 1}
                    onSubmit={(answers) =>
                      continueAfterQuestionAnswer(msg.agentQuestions!, answers)
                    }
                  />
                )}
              </div>
            )}
            {msg.role === "user" && (!msg.kind || msg.kind === "normal") && (
              <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {streamStatus && streaming && (
        <div className="px-4 py-1.5 text-xs text-muted-foreground bg-muted/30 border-t border-border/30 flex items-center gap-2">
          <Loader2 className="w-3 h-3 animate-spin shrink-0" />
          {streamStatus}
        </div>
      )}

      {error && (
        <div className="px-4 py-2 text-sm text-destructive bg-destructive/10 border-t border-destructive/20">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-4 border-t border-border/40 flex gap-2 relative">
        {suggestions.length > 0 && (
          <div className="absolute bottom-full left-4 right-4 mb-1 z-30 rounded-lg border border-border/50 bg-card shadow-lg max-h-40 overflow-y-auto">
            {suggestions.map((s) => (
              <button
                key={`${s.prefix}-${s.label}`}
                type="button"
                className="w-full text-left px-3 py-2 text-xs hover:bg-muted/50 flex justify-between gap-2"
                onClick={() => applySuggestion(s)}
              >
                <span className="font-medium">{s.label}</span>
                {s.description && (
                  <span className="text-muted-foreground truncate">{s.description}</span>
                )}
              </button>
            ))}
          </div>
        )}
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setSuggestions([]);
          }}
          placeholder="Ask Life OS… (/ # @ commands)"
          disabled={streaming}
          className="flex-1 px-3 py-2 rounded-lg border border-border/50 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <Button type="submit" disabled={streaming || !input.trim()}>
          {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Send
        </Button>
      </form>
    </div>
  );
}
