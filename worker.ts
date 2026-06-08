/**
 * Life OS Background Worker
 *
 * Entry point for the background worker process.
 * Starts the cron scheduler and BullMQ workers for automation and agent queues.
 */

import { initializeLifeOS } from "@/lib/startup";
import { createWorker, isRedisAvailable, closeQueues } from "@/lib/queue";
import { stopScheduler } from "@/lib/automation/scheduler";
import { startAgentScheduler, stopAgentScheduler } from "@/lib/agents/scheduler";
import {
  startScheduledHarnessJobs,
  stopScheduledHarnessJobs,
} from "@/lib/agents/harness/scheduled-jobs";
import { executeAgent } from "@/lib/agents/runtime";

console.log("[Worker] Starting Life OS background worker...");

initializeLifeOS();

import "./lib/automation/worker-setup";
import { startHarnessWorker } from "./lib/agents/harness/worker-setup";

startAgentScheduler();
startScheduledHarnessJobs();

void (async () => {
  if (!(await isRedisAvailable())) {
    console.log("[Worker] No Redis — agent cron runs inline via scheduler");
    return;
  }

  const agentWorker = createWorker("agents", async (job) => {
    const { agentId } = job.data;
    if (!agentId) {
      console.warn("[Worker] Received agent job without agentId — skipping");
      return;
    }

    await executeAgent(agentId);
  });

  if (!agentWorker) return;

  agentWorker.on("error", (err) => {
    console.error("[Worker] Agent worker error:", err);
  });

  agentWorker.on("failed", (job, err) => {
    console.error(`[Worker] Agent job ${job?.id} failed:`, err.message);
  });

  await startHarnessWorker();
})();

console.log("[Worker] Life OS background worker ready");

async function shutdown(signal: string) {
  console.log(`[Worker] Received ${signal} — shutting down...`);

  stopScheduler();
  stopAgentScheduler();
  stopScheduledHarnessJobs();

  try {
    await closeQueues();
    console.log("[Worker] Queues closed");
  } catch (e) {
    console.error("[Worker] Error closing queues:", e);
  }

  setTimeout(() => {
    console.log("[Worker] Shutdown complete");
    process.exit(0);
  }, 5_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
