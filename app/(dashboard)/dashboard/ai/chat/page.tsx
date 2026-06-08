"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MessageSquare } from "lucide-react";
import ChatInterface from "@/components/ai/chat-interface";

function ChatPageInner() {
  const params = useSearchParams();
  const prompt = params.get("prompt") ?? undefined;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <MessageSquare className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Life OS Assistant</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Single harness agent — dynamic tools, skills, dev extensions (Pi-style)
        </p>
      </div>
      <ChatInterface initialPrompt={prompt} source="chat" />
    </div>
  );
}

export default function AIChatPage() {
  return (
    <Suspense fallback={<div className="h-96 rounded-xl bg-muted/30 animate-pulse" />}>
      <ChatPageInner />
    </Suspense>
  );
}
