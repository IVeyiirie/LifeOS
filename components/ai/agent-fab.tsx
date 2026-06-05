"use client";

import { useState } from "react";
import { Bot, X } from "lucide-react";
import ChatInterface from "@/components/ai/chat-interface";

export function AgentFab() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 w-12 h-12 rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90 transition-all flex items-center justify-center"
        aria-label="Open Life OS assistant"
      >
        <Bot className="w-5 h-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-end p-4 sm:p-6 pointer-events-none">
          <div
            className="absolute inset-0 bg-background/40 backdrop-blur-[2px] pointer-events-auto"
            onClick={() => setOpen(false)}
          />
          <div className="relative w-full max-w-md pointer-events-auto animate-fade-in-up">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-2 rounded-lg bg-card/80 border border-border/50 text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ChatInterface compact source="floating" />
          </div>
        </div>
      )}
    </>
  );
}
