"use client";

import type { ChatMessage } from "@/components/ai/use-harness-chat";

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
}

const SESSIONS_KEY = "life-os-chat-sessions";
const ACTIVE_KEY = "life-os-active-chat-id";
const MAX_SESSIONS = 50;

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

export function loadChatSessions(): ChatSession[] {
  if (!canUseStorage()) return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChatSessions(sessions: ChatSession[]): void {
  if (!canUseStorage()) return;
  const trimmed = sessions
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, MAX_SESSIONS);
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(trimmed));
}

export function getActiveSessionId(): string | null {
  if (!canUseStorage()) return null;
  return localStorage.getItem(ACTIVE_KEY);
}

export function setActiveSessionId(id: string): void {
  if (!canUseStorage()) return;
  localStorage.setItem(ACTIVE_KEY, id);
}

export function createChatSession(): ChatSession {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: "New chat",
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function deriveSessionTitle(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user" && m.content.trim());
  if (!firstUser) return "New chat";
  const text = firstUser.content.trim().replace(/\s+/g, " ");
  return text.length > 48 ? `${text.slice(0, 48)}…` : text;
}

export function upsertSessionMessages(
  sessions: ChatSession[],
  sessionId: string,
  messages: ChatMessage[],
): ChatSession[] {
  const now = new Date().toISOString();
  const title = deriveSessionTitle(messages);
  return sessions.map((s) =>
    s.id === sessionId
      ? { ...s, messages, title, updatedAt: now }
      : s,
  );
}

export function deleteChatSession(
  sessions: ChatSession[],
  sessionId: string,
): { sessions: ChatSession[]; nextActiveId: string | null } {
  const next = sessions.filter((s) => s.id !== sessionId);
  if (next.length === 0) {
    const fresh = createChatSession();
    return { sessions: [fresh], nextActiveId: fresh.id };
  }
  return { sessions: next, nextActiveId: next[0]!.id };
}
