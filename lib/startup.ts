/**
 * Shared server-side startup: agent handlers, seed data, automation dispatcher.
 */

import "@/lib/agents/register-handlers";
import { seedDefaultAgents } from "@/lib/agents/seed";
import { seedDefaultFlashcards } from "@/lib/flashcards/seed";
import { seedDefaultHabits } from "@/lib/habits/seed";
import { initializeRuleDispatcher } from "@/lib/automation/dispatcher";
import { runDayEngineCheck } from "@/lib/day-engine";
import { seedDefaultRoutines } from "@/lib/routines/fs";

let initialized = false;

export function initializeLifeOS(): () => void {
  if (initialized) {
    return () => {};
  }
  initialized = true;

  seedDefaultAgents();
  seedDefaultRoutines().catch(() => {});
  seedDefaultHabits().catch(() => {});
  seedDefaultFlashcards().catch(() => {});

  const cleanupDispatcher = initializeRuleDispatcher();

  runDayEngineCheck().catch((err) => {
    console.warn("[LifeOS] Day engine check failed:", err);
  });

  console.log("[LifeOS] Server initialized (agents + automation + day engine)");

  return cleanupDispatcher;
}
