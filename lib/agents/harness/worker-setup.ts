/**
 * BullMQ worker for async harness jobs (inbox triage, etc.).
 * Imported by worker.ts; inline fallback when Redis is unavailable.
 */

import { createWorker, isRedisAvailable } from "@/lib/queue";
import { runHarnessJob, type HarnessJob } from "@/lib/agents/harness/jobs";

let started = false;

export async function startHarnessWorker(): Promise<void> {
  if (started) return;
  started = true;

  if (!(await isRedisAvailable())) return;

  const worker = createWorker("harness", async (job) => {
    const data = job.data as HarnessJob;
    if (!data?.type) {
      console.warn("[Harness] Job missing type — skipping");
      return;
    }
    await runHarnessJob(data);
  });

  if (!worker) return;

  worker.on("failed", (job, err) => {
    console.error(`[Harness] Job ${job?.id} failed:`, err.message);
  });

  console.log("[Harness] Background job worker started");
}
