import type { AgentQuestion } from "./chat-interaction";

export const HARNESS_AGENT_ID = "life-os";

export type HarnessActionType =
  | "create_task"
  | "complete_task"
  | "create_goal"
  | "create_habit"
  | "log_habit"
  | "create_note"
  | "append_to_note"
  | "update_note_title"
  | "create_flashcard"
  | "capture_inbox"
  | "resolve_inbox_item"
  | "complete_routine"
  | "enqueue_async_job"
  | "write_extension"
  | "reload_harness"
  | "install_package"
  | "uninstall_package"
  | "update_memory_scratchpad";

export type HarnessAsyncJobType = "triage_inbox" | "summarize_pending";

export type HarnessActionPayload =
  | { type: "create_task"; title: string; description?: string; priority?: "low" | "medium" | "high"; dueDate?: string; goalSlug?: string; noteSlug?: string }
  | { type: "complete_task"; id: string }
  | { type: "create_goal"; title: string; description?: string; targetDate?: string }
  | { type: "create_habit"; title: string; slug?: string; description?: string; frequency?: "daily" | "weekly" | "monthly"; target?: number; icon?: string; color?: string }
  | { type: "log_habit"; slug: string; completed?: boolean; note?: string; mood?: number; date?: string }
  | { type: "create_note"; title: string; content: string; slug?: string }
  | { type: "append_to_note"; slug: string; content: string; separator?: string }
  | { type: "update_note_title"; slug: string; title: string }
  | { type: "create_flashcard"; front: string; back: string; deck?: string; tags?: string[] }
  | { type: "capture_inbox"; text: string }
  | { type: "resolve_inbox_item"; id: string; status?: "triaged" | "dismissed" }
  | { type: "complete_routine"; routineId: string; routineName?: string }
  | { type: "enqueue_async_job"; jobType: HarnessAsyncJobType }
  | { type: "write_extension"; filename: string; content: string }
  | { type: "reload_harness" }
  | { type: "install_package"; source: string; skillId?: string }
  | { type: "uninstall_package"; id: string }
  | { type: "update_memory_scratchpad"; content: string; mode?: "append" | "replace" };

export interface ProposedAction {
  id: string;
  label: string;
  description: string;
  payload: HarnessActionPayload;
  createdAt: string;
}

export interface HarnessTurnResult {
  message: string;
  proposedActions: ProposedAction[];
  agentQuestions?: AgentQuestion[];
  rememberExplicit?: string;
  rememberTurn?: string;
  tokensUsed?: { input: number; output: number };
  toolRounds?: number;
  sessionSummary?: {
    summary: string;
    compressedMessageCount: number;
  };
}

export interface HarnessContextSnapshot {
  recentNotes: { slug: string; title: string; updatedAt: string }[];
  activeGoals: { slug: string; title: string; progress?: number; description?: string; targetDate?: string }[];
  routines: {
    id: string;
    name: string;
    schedule: string;
    enabled: boolean;
    stepCount: number;
  }[];
  openTasks: { id: string; title: string; priority: string }[];
  habitsSummary: { total: number; loggedToday: number; topStreak?: string };
  moodSummary: { average30d: number | null; sampleSize: number };
  dayEngine: {
    date: string;
    phase: string;
    inboxPending: number;
    suggestions: { title: string; body: string }[];
    modules: Record<string, { status: string; detail: string }>;
  };
  memories: { text: string; score?: number }[];
}
