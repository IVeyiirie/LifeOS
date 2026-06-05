"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, Bot, Loader2, Send, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSSEChat } from "@/components/ai/use-sse-chat";

interface NoteOption {
  slug: string;
  title: string;
}

interface TutorInterfaceProps {
  notes: NoteOption[];
}

export default function TutorInterface({ notes }: TutorInterfaceProps) {
  const { messages, streaming, error, sendMessage, clearMessages, setMessages } = useSSEChat();
  const [selectedSlug, setSelectedSlug] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [starting, setStarting] = useState(false);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (notes.length > 0 && !selectedSlug) {
      setSelectedSlug(notes[0]!.slug);
    }
  }, [notes, selectedSlug]);

  async function startSession() {
    if (!selectedSlug || starting) return;
    setStarting(true);
    clearMessages();

    try {
      const res = await fetch("/api/ai/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start", noteSlug: selectedSlug }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to start session");
      }

      const data = (await res.json()) as {
        sessionId: string;
        noteTitle: string;
        initialMessage: string;
      };

      setSessionId(data.sessionId);
      setNoteTitle(data.noteTitle);
      if (data.initialMessage) {
        setMessages([{ role: "assistant", content: data.initialMessage }]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setStarting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!sessionId || !input.trim() || streaming) return;

    const message = input.trim();
    setInput("");

    await sendMessage(message, "/api/ai/tutor", {
      action: "chat",
      sessionId,
      message,
    });
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border/50 bg-card/30 p-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-end">
          <div className="flex-1 w-full">
            <label className="text-sm font-medium mb-1.5 block">Select a note to study</label>
            <select
              value={selectedSlug}
              onChange={(e) => {
                setSelectedSlug(e.target.value);
                setSessionId(null);
                clearMessages();
              }}
              className="w-full px-3 py-2 rounded-lg border border-border/50 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            >
              {notes.map((n) => (
                <option key={n.slug} value={n.slug}>
                  {n.title}
                </option>
              ))}
            </select>
          </div>
          <Button onClick={startSession} disabled={starting || !selectedSlug}>
            {starting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <BookOpen className="w-4 h-4" />
            )}
            {sessionId ? "Restart Session" : "Start Tutoring"}
          </Button>
        </div>
        {sessionId && (
          <p className="text-xs text-muted-foreground mt-2">
            Active session on: <span className="font-medium">{noteTitle}</span>
          </p>
        )}
      </div>

      <div className="flex flex-col h-[calc(100vh-20rem)] rounded-xl border border-border/50 bg-card/30 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border/40">
          <Bot className="w-5 h-5 text-primary" />
          <span className="font-medium">Socratic Tutor</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {!sessionId && (
            <div className="text-center py-16 text-muted-foreground">
              <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Pick a note and start a tutoring session.</p>
              <p className="text-xs mt-1">The tutor uses the Socratic method to help you learn.</p>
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
                className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/60"
                }`}
              >
                {msg.content || (streaming && i === messages.length - 1 ? "…" : "")}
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
            placeholder={sessionId ? "Answer or ask a question..." : "Start a session first"}
            disabled={!sessionId || streaming}
            className="flex-1 px-3 py-2 rounded-lg border border-border/50 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50"
          />
          <Button type="submit" disabled={!sessionId || streaming || !input.trim()}>
            {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}
