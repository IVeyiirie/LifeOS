import type { AppUpdate } from "./types";

/** Curated release notes — add new entries at the top. */
export const CHANGELOG: AppUpdate[] = [
  {
    id: "2026-06-06-fitness-calculator-servings",
    date: "2026-06-06",
    title: "Calorie calculator & food servings",
    summary: "TDEE calculator with goal-based targets, plus multiple serving sizes per food for accurate meal logging.",
    items: [
      { tag: "feature", text: "Calculator tab: Mifflin-St Jeor BMR/TDEE, activity levels, lose/maintain/bulk goals." },
      { tag: "feature", text: "Apply calculated calorie & protein targets directly to fitness settings." },
      { tag: "feature", text: "Multiple servings per food (100g/150g/200g chicken, scoop sizes, etc.) with serving picker in meal logger." },
      { tag: "improvement", text: "Food DB tab: expand foods to view/add servings; catalog imports include multi-serving data." },
    ],
  },
  {
    id: "2026-06-06-fitness-meals",
    date: "2026-06-06",
    title: "Fitness meal logging upgrade",
    summary: "Meals tab is now a full nutrition hub — multi-select logging, presets, categories, AI coach, and 35+ catalog foods.",
    items: [
      { tag: "feature", text: "Multi-select meal logger: pick several foods, set quantities, log in one tap." },
      { tag: "feature", text: "Meal presets (Bulking breakfast, Post-workout stack, etc.) + category filters & search." },
      { tag: "feature", text: "Fitness Coach AI tab — ask what to eat next, apply suggestions with Log it." },
      { tag: "feature", text: "35+ built-in foods, favorites, recent quick-add, 7-day calorie chart." },
    ],
  },
  {
    id: "2026-06-06-fitness",
    date: "2026-06-06",
    title: "Fitness hub",
    summary:
      "New Fitness page for calorie logging, personal food database, exercise library, workout & weight tracking — wired to your 60kg goal.",
    items: [
      { tag: "feature", text: "Fitness dashboard at /dashboard/fitness — Today, Foods, Exercises, Workouts tabs." },
      { tag: "feature", text: "Personal food database + meal logging with calorie/protein totals." },
      { tag: "feature", text: "Exercise creator and workout logger; weight trend toward 60kg." },
      { tag: "improvement", text: "Seeded bulking foods, exercises, 6 goal tasks, and linked habits for achieve-60kg." },
    ],
  },
  {
    id: "2026-06-06-interactive-chat",
    date: "2026-06-06",
    title: "Cursor-style chat interactions",
    summary:
      "Agent questions and action approvals now use multi-choice cards with Explain it yourself — and the agent keeps talking after you respond.",
    items: [
      { tag: "feature", text: "agentQuestions: multi-choice pills + free-text \"Explain it yourself\" in chat." },
      { tag: "feature", text: "Action approval: Approve all / selected / skip / explain — then auto-continues." },
      { tag: "improvement", text: "Conversation continues after approve, reject, or answering a question — no dead ends." },
    ],
  },
  {
    id: "2026-06-06-autonomous-agent",
    date: "2026-06-06",
    title: "Autonomous agent mode",
    summary:
      "The harness agent now acts as an operator — it decides titles, frequencies, and batch setups from your goals instead of asking you to fill forms.",
    items: [
      { tag: "improvement", text: "Autonomy guide in system prompt: gather context, decide defaults, batch-propose actions." },
      { tag: "improvement", text: "Up to 10 proposed actions per turn (e.g. 6 habits at once)." },
      { tag: "feature", text: "Approve all / Reject all buttons for batch action cards in chat." },
      { tag: "improvement", text: "Goal descriptions and target dates included in agent context." },
    ],
  },
  {
    id: "2026-06-06-harness-tools",
    date: "2026-06-06",
    title: "Expanded harness tool library",
    summary:
      "The Life OS agent now has 30+ read tools and 18 write actions covering habits, notes, tasks, goals, inbox, flashcards, and memory.",
    items: [
      { tag: "feature", text: "Read tools: review_notes, semantic_search_notes, get_habit_streaks, get_mood_trends, get_day_overview, list_inbox, list_due_flashcards, recall_memories, and more." },
      { tag: "feature", text: "Write actions: create_habit, log_habit, create_note, append_to_note, complete_task, create_flashcard, resolve_inbox_item." },
      { tag: "improvement", text: "New chat slash commands: /review, /inbox, /day, /memory, /streaks, /semantic." },
      { tag: "improvement", text: "MCP server extended with review_notes, list_inbox, get_day_overview, create_habit, create_task." },
    ],
  },
  {
    id: "2026-06-06-harness-upgrade",
    date: "2026-06-06",
    title: "Harness upgrade: streaming, commands, MCP",
    summary:
      "Major Life OS agent harness improvements — real Deepseek streaming, chat commands, context budgets, memory primer, scheduled jobs, and MCP server.",
    items: [
      { tag: "feature", text: "Real token streaming from Deepseek with tool-round status (Thinking…, Using tools…)." },
      { tag: "feature", text: "Chat commands: /search, /web, /tasks, #goals, @note-slug — with autocomplete in chat." },
      { tag: "feature", text: "Context budget presets (efficient / balanced / thorough) and session memory primer." },
      { tag: "feature", text: "Scheduled harness jobs (cron prompts) — Settings → Scheduled harness jobs." },
      { tag: "feature", text: "MCP server for external clients: npm run mcp (search_notes, list_tasks, web_search, …)." },
      { tag: "improvement", text: "New read tools: list_goals, list_habits, get_habit_logs, search_app; MEMORY.md scratchpad." },
    ],
  },
  {
    id: "2026-06-06-chat-personas",
    date: "2026-06-06",
    title: "Chat sessions & agent personas",
    summary: "Persisted chat history with session management and configurable assistant behavior styles.",
    items: [
      { tag: "feature", text: "Chat sessions saved in localStorage — switch, reset, delete, or start new chats." },
      { tag: "feature", text: "Agent personas: Default, Coach, Concise, Socratic, and Custom instructions." },
      { tag: "improvement", text: "Persona selector in chat header; full settings under Settings → Agent persona." },
    ],
  },
  {
    id: "2026-06-06-daily-brief",
    date: "2026-06-06",
    title: "Daily Brief & memory consolidation",
    summary: "Proactive morning brief on the dashboard plus weekly Hindsight memory synthesis.",
    items: [
      { tag: "feature", text: "Daily Brief card — priorities, today's schedule, memory insight, and optional web topics." },
      { tag: "feature", text: "Hindsight reflect() wired into nightly Knowledge Consolidation agent." },
      { tag: "improvement", text: "Daily Brief toggle and web topic settings (Settings → Daily Brief)." },
      { tag: "fix", text: "AI digest respects digestEnabled setting." },
    ],
  },
  {
    id: "2026-06-06-offline-first",
    date: "2026-06-06",
    title: "Offline-first editing",
    summary: "Edit notes, tasks, and habits without a server connection — changes sync when you're back online.",
    items: [
      { tag: "feature", text: "IndexedDB mirror for notes, tasks, habits, calendar, and day overview with background hydration." },
      { tag: "feature", text: "Offline edits queue locally and flush automatically with last-write-wins sync." },
      { tag: "feature", text: "Tasks: create, complete, rename, and delete offline. Calendar quick-add works offline." },
      { tag: "feature", text: "Habit check-offs persist offline and sync on reconnect." },
      { tag: "improvement", text: "Dashboard shell and priority routes precached for cold-start offline access." },
      { tag: "improvement", text: "AI assistant hidden while offline; unified sync banner for all pending changes." },
    ],
  },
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
