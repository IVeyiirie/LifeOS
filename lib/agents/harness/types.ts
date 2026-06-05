export const HARNESS_AGENT_ID = "life-os";

export type HarnessActionType =
  | "create_task"
  | "create_goal"
  | "update_note_title"
  | "complete_routine"
  | "capture_inbox"
  | "enqueue_async_job";

export type HarnessAsyncJobType = "triage_inbox" | "summarize_pending";

export type HarnessActionPayload =
  | { type: "create_task"; title: string; description?: string; priority?: "low" | "medium" | "high"; dueDate?: string; goalSlug?: string; noteSlug?: string }
  | { type: "create_goal"; title: string; description?: string; targetDate?: string }
  | { type: "update_note_title"; slug: string; title: string }
  | { type: "complete_routine"; routineId: string; routineName?: string }
  | { type: "capture_inbox"; text: string }
  | { type: "enqueue_async_job"; jobType: HarnessAsyncJobType };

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
  activeGoals: { slug: string; title: string; progress?: number }[];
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
