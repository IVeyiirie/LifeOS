/**
 * Life OS Background Worker
 *
 * Entry point for the background worker process.
 * Starts the cron scheduler and BullMQ workers for automation and agent queues.
 */

import { createWorker, automationQueue, agentQueue } from "@/lib/queue";
import { stopScheduler } from "@/lib/automation/scheduler";
import { startAgentScheduler, stopAgentScheduler } from "@/lib/agents/scheduler";
import { executeAgent } from "@/lib/agents/runtime";

console.log("[Worker] Starting Life OS background worker...");

import { initializeLifeOS } from "@/lib/startup";
initializeLifeOS();

// Import automation worker setup — starts scheduler and creates automation worker
import "./lib/automation/worker-setup";

// ── Agent scheduler ────────────────────────────────────────────────

startAgentScheduler();

// ── Agent worker ───────────────────────────────────────────────────

const agentWorker = createWorker("agents", async (job) => {
  const { agentId } = job.data;
  if (!agentId) {
    console.warn("[Worker] Received agent job without agentId — skipping");
    return;
  }

  await executeAgent(agentId);
});

agentWorker.on("error", (err) => {
  console.error("[Worker] Agent worker error:", err);
});

agentWorker.on("failed", (job, err) => {
  console.error(
    `[Worker] Agent job ${job?.id} failed:`,
    err.message,
  );
});

console.log("[Worker] Life OS background worker ready");

// ── Graceful shutdown ────────────────────────────────────────────

async function shutdown(signal: string) {
  console.log(`[Worker] Received ${signal} — shutting down...`);

  stopScheduler();
  stopAgentScheduler();

  try {
    await automationQueue.close();
    console.log("[Worker] Automation queue closed");
  } catch (e) {
    console.error("[Worker] Error closing automation queue:", e);
  }

  try {
    await agentQueue.close();
    console.log("[Worker] Agent queue closed");
  } catch (e) {
    console.error("[Worker] Error closing agent queue:", e);
  }

  // Give workers time to finish current jobs
  setTimeout(() => {
    console.log("[Worker] Shutdown complete");
    process.exit(0);
  }, 5_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
