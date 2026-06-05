import { z } from "zod";

export const dayProgressSchema = z.object({
  date: z.string(),
  completedRoutineIds: z.array(z.string()).default([]),
  lastCheckAt: z.string().optional(),
});

export type DayProgress = z.infer<typeof dayProgressSchema>;

export interface DayModuleStatus {
  label: string;
  href: string;
  status: "done" | "pending" | "suggested" | "idle";
  detail: string;
}

export interface DayOverview {
  date: string;
  phase: "morning" | "day" | "evening";
  modules: {
    routines: DayModuleStatus;
    review: DayModuleStatus;
    automation: DayModuleStatus;
    notifications: DayModuleStatus;
  };
  inboxPending: number;
  suggestions: Array<{ title: string; body: string; href: string }>;
}
