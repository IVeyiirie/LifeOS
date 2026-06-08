/** Built-in read tool names — kept separate to avoid circular imports. */
export const BUILTIN_READ_TOOL_NAMES = [
  // Notes
  "search_notes",
  "semantic_search_notes",
  "get_note",
  "review_notes",
  "list_recent_notes",
  // Tasks
  "list_open_tasks",
  "list_all_tasks",
  "get_task",
  // Goals
  "list_goals",
  "get_goal",
  // Habits & mood
  "list_habits",
  "get_habit",
  "get_habit_logs",
  "get_habit_streaks",
  "get_mood_trends",
  // Day & review
  "get_day_overview",
  "get_daily_review",
  "get_calendar_events",
  "list_routines",
  // Inbox & flashcards
  "list_inbox",
  "list_due_flashcards",
  "list_flashcard_decks",
  // Memory & search
  "recall_memories",
  "search_app",
  "web_search",
  // Harness meta
  "read_harness_file",
  "list_harness_tools",
  "list_skills",
  "load_skill",
  "list_packages",
] as const;

export const BUILTIN_WRITE_ACTION_TYPES = [
  // Life OS core
  "create_task",
  "complete_task",
  "create_goal",
  "create_habit",
  "log_habit",
  "create_note",
  "append_to_note",
  "update_note_title",
  "create_flashcard",
  "capture_inbox",
  "resolve_inbox_item",
  "complete_routine",
  // Async & harness
  "enqueue_async_job",
  "write_extension",
  "reload_harness",
  "install_package",
  "uninstall_package",
  "update_memory_scratchpad",
] as const;

export type BuiltinReadToolName = (typeof BUILTIN_READ_TOOL_NAMES)[number];
export type BuiltinWriteActionType = (typeof BUILTIN_WRITE_ACTION_TYPES)[number];

export const READ_TOOL_DOCS: Record<
  string,
  { description: string; args: string }
> = {
  search_notes: {
    description: "Full-text search notes",
    args: '{ "query": string, "limit"?: number }',
  },
  semantic_search_notes: {
    description: "Semantic / memory search over notes (Learning Mode)",
    args: '{ "query": string, "limit"?: number }',
  },
  get_note: {
    description: "Read a note by slug",
    args: '{ "slug": string, "maxChars"?: number }',
  },
  review_notes: {
    description: "Review recently updated notes with snippets",
    args: '{ "limit"?: number, "days"?: number }',
  },
  list_recent_notes: {
    description: "List notes by recency",
    args: '{ "limit"?: number }',
  },
  list_open_tasks: {
    description: "List incomplete tasks",
    args: '{ "limit"?: number }',
  },
  list_all_tasks: {
    description: "List tasks (optionally include completed)",
    args: '{ "limit"?: number, "includeCompleted"?: boolean }',
  },
  get_task: {
    description: "Get a task by id",
    args: '{ "id": string }',
  },
  list_goals: {
    description: "List goals",
    args: '{ "limit"?: number, "status"?: "active"|"completed"|"paused" }',
  },
  get_goal: {
    description: "Get goal details and progress",
    args: '{ "slug": string }',
  },
  list_habits: {
    description: "List habits",
    args: '{ "limit"?: number }',
  },
  get_habit: {
    description: "Get habit definition by slug",
    args: '{ "slug": string }',
  },
  get_habit_logs: {
    description: "Recent log entries for a habit",
    args: '{ "slug": string, "days"?: number }',
  },
  get_habit_streaks: {
    description: "Current and longest streaks for all habits",
    args: "{}",
  },
  get_mood_trends: {
    description: "Mood trend over recent days",
    args: '{ "days"?: number }',
  },
  get_day_overview: {
    description: "Day engine overview — routines, review, inbox, suggestions",
    args: "{}",
  },
  get_daily_review: {
    description: "Due flashcards, remaining habits, random note for review",
    args: "{}",
  },
  get_calendar_events: {
    description: "Calendar events in a date range",
    args: '{ "start"?: "YYYY-MM-DD", "end"?: "YYYY-MM-DD", "limit"?: number }',
  },
  list_routines: {
    description: "Morning/evening routines",
    args: "{}",
  },
  list_inbox: {
    description: "Inbox captures",
    args: '{ "status"?: "pending"|"triaged"|"dismissed", "limit"?: number }',
  },
  list_due_flashcards: {
    description: "Flashcards due for review today",
    args: '{ "limit"?: number }',
  },
  list_flashcard_decks: {
    description: "Flashcard decks with card counts",
    args: "{}",
  },
  recall_memories: {
    description: "Recall agent memories from Hindsight",
    args: '{ "query"?: string, "limit"?: number }',
  },
  search_app: {
    description: "Grep-like search over data/, harness, and skills",
    args: '{ "query": string, "limit"?: number }',
  },
  web_search: {
    description: "Search the public web",
    args: '{ "query": string, "limit"?: number }',
  },
  read_harness_file: {
    description: "Read harness source, config, extensions, or skills",
    args: '{ "path": string }',
  },
  list_harness_tools: {
    description: "List all registered read tools and write actions",
    args: "{}",
  },
  list_skills: {
    description: "List installed skill packages",
    args: "{}",
  },
  load_skill: {
    description: "Load a skill's SKILL.md instructions",
    args: '{ "id": string }',
  },
  list_packages: {
    description: "List harness-installed skill packages",
    args: "{}",
  },
};

export const WRITE_ACTION_DOCS: Record<string, string> = {
  create_task:
    '{ type: "create_task", title, description?, priority?, dueDate?, goalSlug?, noteSlug? }',
  complete_task: '{ type: "complete_task", id: string }',
  create_goal: '{ type: "create_goal", title, description?, targetDate? }',
  create_habit:
    '{ type: "create_habit", title, slug?, description?, frequency?, target?, icon?, color? }',
  log_habit:
    '{ type: "log_habit", slug, completed?, note?, mood?, date? } — log today by default',
  create_note:
    '{ type: "create_note", title, content, slug? } — creates markdown note',
  append_to_note:
    '{ type: "append_to_note", slug, content, separator?: "\\n\\n" }',
  update_note_title: '{ type: "update_note_title", slug, title }',
  create_flashcard:
    '{ type: "create_flashcard", front, back, deck?, tags? }',
  capture_inbox: '{ type: "capture_inbox", text }',
  resolve_inbox_item:
    '{ type: "resolve_inbox_item", id, status?: "triaged"|"dismissed" }',
  complete_routine: '{ type: "complete_routine", routineId, routineName? }',
  enqueue_async_job:
    '{ type: "enqueue_async_job", jobType: "triage_inbox"|"summarize_pending" }',
  write_extension:
    '{ type: "write_extension", filename, content } — dev only',
  reload_harness: '{ type: "reload_harness" }',
  install_package:
    '{ type: "install_package", source, skillId? }',
  uninstall_package: '{ type: "uninstall_package", id }',
  update_memory_scratchpad:
    '{ type: "update_memory_scratchpad", content, mode?: "append"|"replace" }',
};
