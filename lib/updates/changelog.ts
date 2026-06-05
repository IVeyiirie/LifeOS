import type { AppUpdate } from "./types";

/** Curated release notes — add new entries at the top. */
export const CHANGELOG: AppUpdate[] = [
  {
    id: "2026-06-05-agent-guide",
    date: "2026-06-05",
    title: "Smarter AI assistant",
    summary: "The harness agent now knows every major feature and auto-starts fresh chats before context overflows.",
    items: [
      { tag: "feature", text: "Agent system prompt includes full app map, tool usage guide, and feature boundaries." },
      { tag: "improvement", text: "Long chats auto-summarize around ~50k tokens (1M window); manual New chat still available." },
    ],
  },
  {
    id: "2026-06-05-updates-tab",
    date: "2026-06-05",
    version: "0.1.0",
    title: "Updates feed & landing polish",
    summary: "A dedicated place to read what's new, plus a cleaner marketing homepage.",
    items: [
      { tag: "feature", text: "New Updates page in the sidebar for release notes and big changes." },
      { tag: "improvement", text: "Landing page feature cards now use rounded panels, padding, and visible illustrations." },
    ],
  },
  {
    id: "2026-06-05-inbox-capture",
    date: "2026-06-05",
    title: "Inbox capture reliability",
    summary: "Quick capture from the command palette now shows up immediately in the inbox.",
    items: [
      { tag: "fix", text: "Inbox list refreshes after command-palette capture, including when already on the inbox page." },
      { tag: "improvement", text: "Enter key submits capture text; empty inbox opens the command palette on click." },
    ],
  },
  {
    id: "2026-06-05-harness",
    date: "2026-06-05",
    title: "Life OS AI harness",
    summary: "Unified assistant with context, tools, and permission-gated actions.",
    items: [
      { tag: "feature", text: "Harness agent chat with streaming responses and approve/reject proposed actions." },
      { tag: "feature", text: "Floating assistant FAB and ⌘K → Ask assistant from anywhere in the dashboard." },
      { tag: "feature", text: "Async jobs for inbox triage and summaries via background worker." },
      { tag: "feature", text: "AI Usage panel in Settings with token counts and monthly cost estimates." },
    ],
  },
  {
    id: "2026-06-04-stability",
    date: "2026-06-04",
    title: "Stability & performance",
    summary: "Fixes for hydration, caching, and dev-server reliability.",
    items: [
      { tag: "fix", text: "PWA service worker disabled in development to prevent stale JS hydration mismatches." },
      { tag: "fix", text: "Sidebar duplicate Inbox label renamed to Notifications." },
      { tag: "improvement", text: "Insights page loads data on the server to avoid client hydration flicker." },
      { tag: "improvement", text: "Redis queue gracefully degrades when Docker services are offline." },
    ],
  },
  {
    id: "2026-06-01-core",
    date: "2026-06-01",
    title: "Life OS core",
    summary: "Initial self-hosted workspace for notes, habits, goals, and AI.",
    items: [
      { tag: "feature", text: "Dashboard with day engine, quick actions, AI digest, and health status." },
      { tag: "feature", text: "Notes, habits, goals, tasks, flashcards, graph, and semantic search." },
      { tag: "feature", text: "Automation rules, background agents, routines, and capture inbox." },
      { tag: "feature", text: "Custom themes, PWA install, and import/export." },
    ],
  },
];

export function getChangelog(): AppUpdate[] {
  return [...CHANGELOG].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}
