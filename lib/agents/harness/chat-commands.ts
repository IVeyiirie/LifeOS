/**
 * Chat command parser for Life OS harness.
 * Supports `/tool`, `#tag`, and `@reference` prefixes in user messages.
 */

export type ChatCommandReference = {
  type: "note" | "task" | "goal" | "habit";
  id: string;
};

export type ChatCommandToolHint = {
  tool: string;
  args: Record<string, unknown>;
  raw: string;
};

export type ParsedChatCommands = {
  /** Message with command tokens removed for display (optional strip). */
  displayMessage: string;
  /** Original message passed to the model (includes command context appendix). */
  enrichedMessage: string;
  toolHints: ChatCommandToolHint[];
  tags: string[];
  references: ChatCommandReference[];
};

const TAG_ALIASES: Record<string, string> = {
  habit: "habits",
  habits: "habits",
  goal: "goals",
  goals: "goals",
  note: "notes",
  notes: "notes",
  memory: "memory",
  memories: "memory",
  task: "tasks",
  tasks: "tasks",
  routine: "routines",
  routines: "routines",
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Built-in slash commands mapped to read tool hints. */
const SLASH_TOOLS: Record<string, string> = {
  search: "search_notes",
  semantic: "semantic_search_notes",
  notes: "search_notes",
  note: "get_note",
  review: "review_notes",
  recent: "list_recent_notes",
  tasks: "list_open_tasks",
  task: "list_open_tasks",
  calendar: "get_calendar_events",
  web: "web_search",
  goals: "list_goals",
  habits: "list_habits",
  streaks: "get_habit_streaks",
  mood: "get_mood_trends",
  day: "get_day_overview",
  inbox: "list_inbox",
  flashcards: "list_due_flashcards",
  memory: "recall_memories",
  grep: "search_app",
};

export function parseChatCommands(message: string): ParsedChatCommands {
  const toolHints: ChatCommandToolHint[] = [];
  const tags = new Set<string>();
  const references: ChatCommandReference[] = [];
  const strippedParts: string[] = [];

  const tokens = message.split(/(\s+)/);

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    if (!token.trim()) {
      strippedParts.push(token);
      continue;
    }

    if (token.startsWith("/")) {
      const slash = parseSlashCommand(token, tokens, i);
      if (slash) {
        toolHints.push(slash.hint);
        i = slash.nextIndex;
        continue;
      }
    }

    if (token.startsWith("#")) {
      const tag = token.slice(1).replace(/[^a-zA-Z0-9_-]/g, "").toLowerCase();
      const normalized = TAG_ALIASES[tag] ?? tag;
      if (normalized) tags.add(normalized);
      continue;
    }

    if (token.startsWith("@")) {
      const ref = parseReference(token.slice(1));
      if (ref) {
        references.push(ref);
        continue;
      }
    }

    strippedParts.push(token);
  }

  const displayMessage = strippedParts.join("").trim() || message.trim();
  const appendix = buildCommandAppendix(toolHints, tags, references);
  const enrichedMessage = appendix
    ? `${displayMessage}\n\n${appendix}`
    : displayMessage;

  return {
    displayMessage,
    enrichedMessage,
    toolHints,
    tags: [...tags],
    references,
  };
}

function parseSlashCommand(
  token: string,
  tokens: string[],
  startIndex: number,
): { hint: ChatCommandToolHint; nextIndex: number } | null {
  const body = token.slice(1);
  const spaceIdx = body.indexOf(" ");
  const cmd = (spaceIdx >= 0 ? body.slice(0, spaceIdx) : body).toLowerCase();
  const inlineArgs = spaceIdx >= 0 ? body.slice(spaceIdx + 1).trim() : "";

  let rest = inlineArgs;
  let nextIndex = startIndex;
  if (!rest) {
    const restTokens: string[] = [];
    for (let j = startIndex + 1; j < tokens.length; j++) {
      const t = tokens[j]!;
      if (t.startsWith("/") || t.startsWith("#") || t.startsWith("@")) break;
      restTokens.push(t);
      nextIndex = j;
    }
    rest = restTokens.join("").trim();
  }

  const toolName = SLASH_TOOLS[cmd] ?? cmd;
  const args = buildToolArgs(toolName, cmd, rest);
  if (!toolName) return null;

  return {
    hint: {
      tool: toolName,
      args,
      raw: token + (rest ? ` ${rest}` : ""),
    },
    nextIndex,
  };
}

function buildToolArgs(
  toolName: string,
  cmd: string,
  rest: string,
): Record<string, unknown> {
  switch (toolName) {
    case "search_notes":
    case "semantic_search_notes":
    case "web_search":
    case "search_app":
    case "recall_memories":
      return { query: rest || cmd };
    case "get_note":
    case "get_habit":
    case "get_goal":
    case "get_task":
      return { slug: rest.split(/\s+/)[0] ?? "", id: rest.split(/\s+/)[0] ?? "" };
    case "get_habit_logs":
      return { slug: rest.split(/\s+/)[0] ?? "", days: 14 };
    case "review_notes":
      return { limit: parseInt(rest, 10) || 8, days: 14 };
    case "list_open_tasks":
    case "list_all_tasks":
    case "list_goals":
    case "list_habits":
    case "list_recent_notes":
    case "list_inbox":
    case "list_due_flashcards":
      return { limit: parseInt(rest, 10) || 10 };
    case "get_mood_trends":
    case "get_habit_streaks":
      return rest ? { days: parseInt(rest, 10) || 30 } : {};
    default:
      return rest ? { query: rest } : {};
  }
}

function parseReference(raw: string): ChatCommandReference | null {
  const id = raw.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!id) return null;
  if (UUID_RE.test(id)) return { type: "task", id };
  if (id.includes("-") && id.length > 8) return { type: "note", id: id.toLowerCase() };
  return { type: "habit", id: id.toLowerCase() };
}

function buildCommandAppendix(
  toolHints: ChatCommandToolHint[],
  tags: Set<string>,
  references: ChatCommandReference[],
): string {
  const lines: string[] = [];
  if (toolHints.length > 0) {
    lines.push(
      "[Chat commands — user requested direct tool hints; prefer these on first tool round:]",
      ...toolHints.map(
        (h) => `- /${h.raw.split(/\s/)[0]?.replace(/^\//, "")} → ${h.tool}(${JSON.stringify(h.args)})`,
      ),
    );
  }
  if (tags.size > 0) {
    lines.push(
      `[Context focus tags: ${[...tags].join(", ")} — prioritize related notes, goals, habits, or memories.]`,
    );
  }
  if (references.length > 0) {
    lines.push(
      "[Referenced entities — load detail if needed:]",
      ...references.map((r) => `- @${r.id} (${r.type})`),
    );
  }
  return lines.join("\n");
}

/** Suggestions for chat input autocomplete (prefix: / # @). */
export type CommandSuggestion = {
  prefix: "/" | "#" | "@";
  label: string;
  insert: string;
  description?: string;
};

export const STATIC_COMMAND_SUGGESTIONS: CommandSuggestion[] = [
  { prefix: "/", label: "/search", insert: "/search ", description: "Search notes" },
  { prefix: "/", label: "/web", insert: "/web ", description: "Web search" },
  { prefix: "/", label: "/tasks", insert: "/tasks", description: "List open tasks" },
  { prefix: "/", label: "/goals", insert: "/goals", description: "List goals" },
  { prefix: "/", label: "/habits", insert: "/habits", description: "List habits" },
  { prefix: "/", label: "/calendar", insert: "/calendar", description: "Calendar events" },
  { prefix: "/", label: "/grep", insert: "/grep ", description: "Search app files" },
  { prefix: "#", label: "#habits", insert: "#habits ", description: "Focus on habits" },
  { prefix: "#", label: "#goals", insert: "#goals ", description: "Focus on goals" },
  { prefix: "#", label: "#notes", insert: "#notes ", description: "Focus on notes" },
  { prefix: "#", label: "#memory", insert: "#memory ", description: "Focus on memories" },
  { prefix: "@", label: "@note-slug", insert: "@", description: "Reference a note" },
  { prefix: "@", label: "@task-id", insert: "@", description: "Reference a task UUID" },
];

export function filterCommandSuggestions(
  input: string,
  extraRefs: CommandSuggestion[] = [],
): CommandSuggestion[] {
  const match = input.match(/(?:^|\s)([/#@][^\s]*)$/);
  if (!match) return [];
  const fragment = match[1]!;
  const prefix = fragment[0] as "/" | "#" | "@";
  const query = fragment.slice(1).toLowerCase();
  const pool = [...STATIC_COMMAND_SUGGESTIONS, ...extraRefs].filter(
    (s) => s.prefix === prefix,
  );
  return pool
    .filter(
      (s) =>
        s.label.toLowerCase().includes(query) ||
        s.insert.toLowerCase().startsWith(fragment.toLowerCase()),
    )
    .slice(0, 8);
}
