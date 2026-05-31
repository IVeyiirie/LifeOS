import { Queue, Worker } from "bullmq";

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

export const automationQueue = new Queue("automation", {
  connection: { url: REDIS_URL },
});

export const agentQueue = new Queue("agents", {
  connection: { url: REDIS_URL },
});

// Helper to create workers
export function createWorker(
  queueName: string,
  processor: (job: any) => Promise<void>,
) {
  return new Worker(queueName, processor, {
    connection: { url: REDIS_URL },
  });
}
