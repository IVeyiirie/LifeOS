"use client";

import { useRef, useState, useEffect } from "react";
import { Bot, Loader2, MessageSquarePlus, Send, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHarnessChat } from "@/components/ai/use-harness-chat";
import { ProposedActions } from "@/components/ai/proposed-actions";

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
    streaming,
    error,
    sessionNotice,
    contextFillRatio,
    sendMessage,
    startNewChat,
  } = useHarnessChat();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const bootstrapped = useRef(false);

  useEffect(() => {
    if (initialPrompt && !bootstrapped.current && messages.length === 0) {
      bootstrapped.current = true;
      sendMessage(initialPrompt, { source });
    }
  }, [initialPrompt, messages.length, sendMessage, source]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const message = input.trim();
    if (!message) return;
    setInput("");
    await sendMessage(message, { source, history: messages });
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  const heightClass = compact
    ? "h-[min(420px,calc(100vh-8rem))]"
    : "h-[calc(100vh-12rem)]";

  return (
    <div
      className={`flex flex-col ${heightClass} rounded-xl border border-border/50 bg-card/30 overflow-hidden`}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/40 gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Bot className="w-5 h-5 text-primary shrink-0" />
          <span className="font-medium truncate">Life OS Assistant</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {messages.length > 0 && contextFillRatio >= 0.75 && (
            <span
              className="hidden sm:inline text-[10px] text-muted-foreground"
              title="Near ~50k tokens — older messages will be summarized automatically"
            >
              {contextFillRatio >= 0.95 ? "Summarizing soon" : "Context"}
            </span>
          )}
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => startNewChat(null)}
              title="Start a new chat"
            >
              <MessageSquarePlus className="w-4 h-4" />
              {!compact && <span className="ml-1.5 hidden sm:inline">New chat</span>}
            </Button>
          )}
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
                <ProposedActions actions={msg.proposedActions} />
              )}
            </div>
            {msg.role === "user" && (
              <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="px-4 py-2 text-sm text-destructive bg-destructive/10 border-t border-destructive/20">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-4 border-t border-border/40 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Life OS anything…"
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
