/**
 * Agents Module — Barrel Export
 *
 * Phase 5b — Life OS Agent Runtime
 */

export type {
  AgentId,
  AgentStatus,
  AgentDefinition,
  AgentRun,
} from "./types";

export {
  listAgents,
  getAgent,
  updateAgent,
  getEnabledAgents,
  recordRun,
  getAgentRuns,
  getRecentRuns,
} from "./store";

export {
  startAgentScheduler,
  stopAgentScheduler,
  getAgentSchedulerStatus,
} from "./scheduler";

export {
  registerAgent,
  getRegisteredAgents,
  executeAgent,
} from "./runtime";

export type { AgentContext, AgentHandler } from "./runtime";
