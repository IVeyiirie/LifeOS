import type { AppUpdate } from "./types";

/** Curated release notes — add new entries at the top. */
export const CHANGELOG: AppUpdate[] = [
  {
    id: "2026-06-05-ci",
    date: "2026-06-05",
    title: "Continuous integration",
    summary: "GitHub Actions now verifies every push and pull request to main.",
    items: [
      { tag: "improvement", text: "CI workflow runs typecheck and production build on push/PR to main." },
    ],
  },
  {
    id: "2026-06-05-note-creator",
    date: "2026-06-05",
    title: "Note creator redesign",
    summary: "A cleaner writing experience with glass styling, Write/Preview mode, and smoother scrolling.",
    items: [
      { tag: "feature", text: "Glass header toolbar with grouped formatting actions and markdown insert snippets." },
      { tag: "feature", text: "Write/Preview toggle, live word and character counts, and horizontal template picker." },
      { tag: "improvement", text: "Wider note editor layout and app-wide thin transparent scrollbars." },
      { tag: "fix", text: "Removed double scrollbars in the note creator so the page scrolls as one surface." },
    ],
  },
  {
    id: "2026-06-05-v1-5",
    date: "2026-06-05",
    version: "1.5",
    title: "Life OS v1.5",
    summary: "Calendar view, offline note drafts, infra health checks, and a Hindsight connection test in Settings.",
    items: [
      { tag: "feature", text: "Calendar page for day and week planning alongside tasks and routines." },
      { tag: "feature", text: "Offline note drafts queue in IndexedDB and sync when you're back online." },
      { tag: "feature", text: "Sync status toast after note saves so you know when changes landed." },
      { tag: "feature", text: "Hindsight connection test in Settings to verify memory bank reachability." },
      { tag: "improvement", text: "npm run infra:status script reports Docker services at a glance." },
    ],
  },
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
