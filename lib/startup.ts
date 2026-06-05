/**
 * Shared server-side startup: agent handlers, seed data, automation dispatcher.
 */

import "@/lib/agents/register-handlers";
import { seedDefaultAgents } from "@/lib/agents/seed";
import { initializeRuleDispatcher } from "@/lib/automation/dispatcher";

let initialized = false;

export function initializeLifeOS(): () => void {
  if (initialized) {
    return () => {};
  }
  initialized = true;

  seedDefaultAgents();

  const cleanupDispatcher = initializeRuleDispatcher();

  console.log("[LifeOS] Server initialized (agents + automation dispatcher)");

  return cleanupDispatcher;
}
