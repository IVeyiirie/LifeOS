/**
 * User-defined recurring harness prompts (Pi/Mistral-style scheduled jobs).
 * Stored in data/harness/jobs.json; executed by the background worker.
 */

import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { runHarnessTurn } from "./run";
import { createNotification } from "@/lib/notifications/store";
import { HARNESS_JOBS_PATH } from "./paths";

export type ScheduledHarnessJob = {
  id: string;
  name: string;
  /** Cron expression (minute hour dom month dow) */
  schedule: string;
  /** Prompt template — supports {{date}} placeholder */
  prompt: string;
  enabled: boolean;
  lastRunAt?: string;
  createdAt: string;
  updatedAt: string;
};

type JobsFile = { jobs: ScheduledHarnessJob[] };

let cache: JobsFile | null = null;

async function loadJobsFile(): Promise<JobsFile> {
  if (cache) return cache;
  try {
    const raw = await readFile(HARNESS_JOBS_PATH, "utf8");
    cache = JSON.parse(raw) as JobsFile;
  } catch {
    cache = { jobs: [] };
    await saveJobsFile(cache);
  }
  return cache;
}

async function saveJobsFile(data: JobsFile): Promise<void> {
  await mkdir(HARNESS_JOBS_PATH.replace(/\/[^/]+$/, ""), { recursive: true });
  await writeFile(HARNESS_JOBS_PATH, JSON.stringify(data, null, 2), "utf8");
  cache = data;
}

export function invalidateScheduledJobsCache(): void {
  cache = null;
}

export async function listScheduledHarnessJobs(): Promise<ScheduledHarnessJob[]> {
  const file = await loadJobsFile();
  return file.jobs.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getScheduledHarnessJob(
  id: string,
): Promise<ScheduledHarnessJob | null> {
  const jobs = await listScheduledHarnessJobs();
  return jobs.find((j) => j.id === id) ?? null;
}

export async function createScheduledHarnessJob(
  input: Pick<ScheduledHarnessJob, "name" | "schedule" | "prompt"> & {
    enabled?: boolean;
  },
): Promise<ScheduledHarnessJob> {
  const now = new Date().toISOString();
  const job: ScheduledHarnessJob = {
    id: randomUUID(),
    name: input.name.trim(),
    schedule: input.schedule.trim(),
    prompt: input.prompt.trim(),
    enabled: input.enabled ?? true,
    createdAt: now,
    updatedAt: now,
  };
  const file = await loadJobsFile();
  file.jobs.push(job);
  await saveJobsFile(file);
  return job;
}

export async function updateScheduledHarnessJob(
  id: string,
  patch: Partial<
    Pick<ScheduledHarnessJob, "name" | "schedule" | "prompt" | "enabled">
  >,
): Promise<ScheduledHarnessJob | null> {
  const file = await loadJobsFile();
  const idx = file.jobs.findIndex((j) => j.id === id);
  if (idx < 0) return null;
  const existing = file.jobs[idx]!;
  file.jobs[idx] = {
    ...existing,
    ...patch,
    name: patch.name?.trim() ?? existing.name,
    schedule: patch.schedule?.trim() ?? existing.schedule,
    prompt: patch.prompt?.trim() ?? existing.prompt,
    updatedAt: new Date().toISOString(),
  };
  await saveJobsFile(file);
  return file.jobs[idx]!;
}

export async function deleteScheduledHarnessJob(id: string): Promise<boolean> {
  const file = await loadJobsFile();
  const before = file.jobs.length;
  file.jobs = file.jobs.filter((j) => j.id !== id);
  if (file.jobs.length === before) return false;
  await saveJobsFile(file);
  return true;
}

function matchField(pattern: string, value: number): boolean {
  if (pattern === "*") return true;
  return pattern.split(",").some((p) => {
    if (p.includes("/")) {
      const [range, stepStr] = p.split("/");
      const step = parseInt(stepStr!, 10);
      if (isNaN(step) || step === 0) return false;
      if (range === "*") return value % step === 0;
      const [s, e] = range!.split("-").map((x) => parseInt(x, 10));
      return value >= s! && value <= e! && (value - s!) % step === 0;
    }
    if (p.includes("-")) {
      const [s, e] = p.split("-").map((x) => parseInt(x, 10));
      return value >= s! && value <= e!;
    }
    return parseInt(p, 10) === value;
  });
}

export function matchCron(expression: string, date: Date): boolean {
  const parts = expression.trim().split(/\s+/);
  if (parts.length < 5) return false;
  const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;
  return (
    matchField(minute!, date.getMinutes()) &&
    matchField(hour!, date.getHours()) &&
    matchField(dayOfMonth!, date.getDate()) &&
    matchField(month!, date.getMonth() + 1) &&
    matchField(dayOfWeek!, date.getDay())
  );
}

function renderPrompt(template: string): string {
  const today = new Date().toISOString().slice(0, 10);
  return template.replace(/\{\{date\}\}/g, today);
}

export async function runScheduledHarnessJob(
  job: ScheduledHarnessJob,
): Promise<{ message: string }> {
  const prompt = renderPrompt(job.prompt);
  const result = await runHarnessTurn(prompt, []);

  createNotification({
    title: `Scheduled: ${job.name}`,
    body: result.message.slice(0, 280),
    href: "/dashboard/ai/chat",
    source: "harness",
  });

  const file = await loadJobsFile();
  const idx = file.jobs.findIndex((j) => j.id === job.id);
  if (idx >= 0) {
    file.jobs[idx]!.lastRunAt = new Date().toISOString();
    await saveJobsFile(file);
  }

  return { message: result.message };
}

let intervalHandle: ReturnType<typeof setInterval> | null = null;
let schedulerRunning = false;

export async function checkScheduledHarnessJobs(): Promise<void> {
  const jobs = await listScheduledHarnessJobs();
  const now = new Date();

  for (const job of jobs) {
    if (!job.enabled) continue;
    try {
      if (!matchCron(job.schedule, now)) continue;
      if (job.lastRunAt) {
        const last = new Date(job.lastRunAt);
        if (now.getTime() - last.getTime() < 60_000) continue;
      }
      console.log(`[HarnessJobs] Running scheduled job: ${job.name}`);
      await runScheduledHarnessJob(job);
    } catch (err) {
      console.error(`[HarnessJobs] Job "${job.name}" failed:`, err);
    }
  }
}

export function startScheduledHarnessJobs(checkIntervalMs = 60_000): void {
  if (schedulerRunning) return;
  schedulerRunning = true;

  checkScheduledHarnessJobs().catch((e) =>
    console.error("[HarnessJobs] Initial check error:", e),
  );

  intervalHandle = setInterval(() => {
    checkScheduledHarnessJobs().catch((e) =>
      console.error("[HarnessJobs] Check error:", e),
    );
  }, checkIntervalMs);
}

export function stopScheduledHarnessJobs(): void {
  if (intervalHandle) clearInterval(intervalHandle);
  intervalHandle = null;
  schedulerRunning = false;
}
