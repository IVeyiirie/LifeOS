/**
 * Life OS Background Worker
 *
 * Entry point for the background worker process.
 * Starts the cron scheduler and BullMQ workers for automation and agent queues.
 */

import { createWorker, automationQueue, agentQueue } from "@/lib/queue";
import { stopScheduler } from "@/lib/automation/scheduler";

console.log("[Worker] Starting Life OS background worker...");

// Import automation worker setup — starts scheduler and creates automation worker
import "./lib/automation/worker-setup";

console.log("[Worker] Life OS background worker ready");

// ── Graceful shutdown ────────────────────────────────────────────

async function shutdown(signal: string) {
  console.log(`[Worker] Received ${signal} — shutting down...`);

  stopScheduler();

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
