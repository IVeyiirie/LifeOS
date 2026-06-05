import { Queue, Worker, type Processor } from "bullmq";

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

let redisOk: boolean | null = null;
let redisCheckedAt = 0;
let redisCheck: Promise<boolean> | null = null;

const REDIS_RECHECK_MS = 60_000;
let warnedUnavailable = false;

let automationQueue: Queue | null = null;
let agentQueue: Queue | null = null;
let harnessQueue: Queue | null = null;

function bullmqConnection() {
  return {
    url: REDIS_URL,
    maxRetriesPerRequest: null as null,
    enableOfflineQueue: false,
    retryStrategy: () => null,
    lazyConnect: true,
  };
}

function warnUnavailableOnce() {
  if (warnedUnavailable) return;
  warnedUnavailable = true;
  console.warn(
    `[Queue] Redis unavailable at ${REDIS_URL} — queue jobs disabled; cron rules run inline in this process. Start Redis with: docker compose up -d redis`,
  );
}

async function probeRedis(): Promise<boolean> {
  try {
    const { default: Redis } = await import("ioredis");
    const client = new Redis(REDIS_URL, {
      maxRetriesPerRequest: 1,
      connectTimeout: 1500,
      lazyConnect: true,
      retryStrategy: () => null,
    });
    // Prevent unhandled 'error' events from flooding the dev console
    client.on("error", () => {});
    await client.connect();
    await client.ping();
    await client.quit();
    redisOk = true;
  } catch {
    redisOk = false;
    warnUnavailableOnce();
  }
  return redisOk;
}

/** Ping Redis; re-probes periodically after failures so Docker restarts recover. */
export async function isRedisAvailable(): Promise<boolean> {
  const now = Date.now();
  if (redisOk === true && now - redisCheckedAt < REDIS_RECHECK_MS) {
    return true;
  }
  if (redisOk === false && now - redisCheckedAt < REDIS_RECHECK_MS) {
    return false;
  }
  if (!redisCheck) {
    redisCheck = probeRedis().finally(() => {
      redisCheck = null;
      redisCheckedAt = Date.now();
    });
  }
  return redisCheck;
}

export function markRedisUnavailable(): void {
  redisOk = false;
  redisCheckedAt = Date.now();
}

export async function getAutomationQueue(): Promise<Queue | null> {
  if (!(await isRedisAvailable())) return null;

  if (!automationQueue) {
    automationQueue = new Queue("automation", {
      connection: bullmqConnection(),
    });
    automationQueue.on("error", (err) => {
      if (String(err).includes("ECONNREFUSED")) {
        markRedisUnavailable();
        automationQueue?.close().catch(() => {});
        automationQueue = null;
      }
    });
  }

  return automationQueue;
}

export async function getAgentQueue(): Promise<Queue | null> {
  if (!(await isRedisAvailable())) return null;

  if (!agentQueue) {
    agentQueue = new Queue("agents", {
      connection: bullmqConnection(),
    });
    agentQueue.on("error", (err) => {
      if (String(err).includes("ECONNREFUSED")) {
        markRedisUnavailable();
        agentQueue?.close().catch(() => {});
        agentQueue = null;
      }
    });
  }

  return agentQueue;
}

export async function getHarnessQueue(): Promise<Queue | null> {
  if (!(await isRedisAvailable())) return null;

  if (!harnessQueue) {
    harnessQueue = new Queue("harness", {
      connection: bullmqConnection(),
    });
    harnessQueue.on("error", (err) => {
      if (String(err).includes("ECONNREFUSED")) {
        markRedisUnavailable();
        harnessQueue?.close().catch(() => {});
        harnessQueue = null;
      }
    });
  }

  return harnessQueue;
}

export function createWorker(
  queueName: string,
  processor: Processor,
): Worker | null {
  if (redisOk !== true) return null;

  return new Worker(queueName, processor, {
    connection: bullmqConnection(),
  });
}

export async function closeQueues(): Promise<void> {
  const closes: Promise<void>[] = [];
  if (automationQueue) {
    closes.push(automationQueue.close().then(() => undefined));
    automationQueue = null;
  }
  if (agentQueue) {
    closes.push(agentQueue.close().then(() => undefined));
    agentQueue = null;
  }
  if (harnessQueue) {
    closes.push(harnessQueue.close().then(() => undefined));
    harnessQueue = null;
  }
  await Promise.all(closes);
}
