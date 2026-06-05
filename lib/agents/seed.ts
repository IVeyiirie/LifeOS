/**
 * Seed default agent definitions on first run.
 */

import { createAgent, getAgent, listAgents } from "./store";
import type { AgentDefinition } from "./types";

const DEFAULT_AGENTS: AgentDefinition[] = [
  {
    id: "wellness",
    name: "Wellness Coach",
    description:
      "Analyzes mood-habit correlations and generates personalized wellness recommendations.",
    schedule: "0 8 * * 0",
    triggers: ["MoodRecorded", "HabitLogged"],
    enabled: true,
    status: "idle",
    runCount: 0,
    errorCount: 0,
  },
  {
    id: "learning",
    name: "Learning Companion",
    description:
      "Reads recent notes and auto-generates flashcards from educational content.",
    schedule: "0 20 * * *",
    triggers: ["NoteCreated", "NoteUpdated"],
    enabled: true,
    status: "idle",
    runCount: 0,
    errorCount: 0,
  },
  {
    id: "consolidation",
    name: "Knowledge Consolidation",
    description:
      "Detects connections between recently modified notes and produces a daily digest.",
    schedule: "0 22 * * *",
    triggers: ["NoteCreated", "NoteUpdated"],
    enabled: true,
    status: "idle",
    runCount: 0,
    errorCount: 0,
  },
];

export function seedDefaultAgents(): void {
  if (listAgents().length > 0) return;

  for (const agent of DEFAULT_AGENTS) {
    if (!getAgent(agent.id)) {
      createAgent(agent);
    }
  }

  console.log("[Agents] Seeded default agent definitions");
}
