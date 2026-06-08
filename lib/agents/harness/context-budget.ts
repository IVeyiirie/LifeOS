/** Client-safe context budget presets (no server/fs imports). */

export type ContextBudgetPreset = "efficient" | "balanced" | "thorough";

export const CONTEXT_BUDGET_PRESETS: Record<
  ContextBudgetPreset,
  {
    label: string;
    systemChars: number;
    memoryChars: number;
    snapshotChars: number;
    historyChars: number;
    noteLimit: number;
    goalLimit: number;
    memoryLimit: number;
  }
> = {
  efficient: {
    label: "Efficient",
    systemChars: 24_000,
    memoryChars: 4_000,
    snapshotChars: 8_000,
    historyChars: 60_000,
    noteLimit: 4,
    goalLimit: 3,
    memoryLimit: 3,
  },
  balanced: {
    label: "Balanced",
    systemChars: 40_000,
    memoryChars: 8_000,
    snapshotChars: 16_000,
    historyChars: 180_000 * 4,
    noteLimit: 8,
    goalLimit: 6,
    memoryLimit: 5,
  },
  thorough: {
    label: "Thorough",
    systemChars: 64_000,
    memoryChars: 16_000,
    snapshotChars: 32_000,
    historyChars: 180_000 * 4,
    noteLimit: 15,
    goalLimit: 10,
    memoryLimit: 10,
  },
};
