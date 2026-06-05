import { MessageSquare } from "lucide-react";
import ChatInterface from "@/components/ai/chat-interface";

export default function AIChatPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <MessageSquare className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">AI Chat</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          General assistant powered by Deepseek — ask about your knowledge base
        </p>
      </div>
      <ChatInterface />
    </div>
  );
}
