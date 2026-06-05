import { randomUUID } from "node:crypto";
import { chatCompleteJson } from "@/lib/ai/deepseek";
import { listInboxItems } from "@/lib/inbox";
import { createNotification } from "@/lib/notifications/store";
import { writeMemory } from "@/lib/agents/memory";
import { HARNESS_AGENT_ID, type HarnessAsyncJobType } from "./types";

export interface HarnessJob {
  id: string;
  type: HarnessAsyncJobType;
  createdAt: string;
}

type TriageSuggestion = {
  itemId: string;
  text: string;
  suggested: "note" | "task" | "dismiss";
  reason: string;
};

export async function runHarnessJob(job: HarnessJob): Promise<void> {
  switch (job.type) {
    case "triage_inbox":
      await runTriageInboxJob(job.id);
      break;
    case "summarize_pending":
      await runSummarizePendingJob(job.id);
      break;
  }
}

async function runTriageInboxJob(jobId: string): Promise<void> {
  const pending = listInboxItems("pending");
  if (pending.length === 0) {
    createNotification({
      title: "Inbox triage complete",
      body: "No pending captures to triage.",
      href: "/dashboard/inbox",
      source: "harness",
    });
    return;
  }

  const batch = pending.slice(0, 15);
  const raw = await chatCompleteJson<{ suggestions: TriageSuggestion[] }>([
    {
      role: "system",
      content: `You triage inbox captures for Life OS. For each item suggest: note, task, or dismiss. Reply JSON: { "suggestions": [{ "itemId", "text", "suggested", "reason" }] }`,
    },
    {
      role: "user",
      content: JSON.stringify(
        batch.map((i) => ({ itemId: i.id, text: i.text.slice(0, 400) })),
      ),
    },
  ]);

  const suggestions = raw?.suggestions ?? [];
  const summary =
    suggestions.length > 0
      ? suggestions
          .slice(0, 5)
          .map((s) => `• ${s.suggested}: ${s.text.slice(0, 60)} — ${s.reason}`)
          .join("\n")
      : `Reviewed ${batch.length} capture(s). Open inbox to triage manually.`;

  await writeMemory({
    agentId: HARNESS_AGENT_ID,
    type: "summary",
    content: `Inbox triage job ${jobId}: ${batch.length} items analyzed.`,
    tags: ["async-job", "inbox"],
  });

  createNotification({
    title: `Inbox triage ready (${batch.length} items)`,
    body: summary,
    href: "/dashboard/inbox",
    source: "harness",
  });
}

async function runSummarizePendingJob(jobId: string): Promise<void> {
  const pending = listInboxItems("pending");
  createNotification({
    title: "Inbox summary",
    body:
      pending.length === 0
        ? "Inbox is empty."
        : `${pending.length} pending capture(s). Latest: "${pending[0]!.text.slice(0, 80)}"`,
    href: "/dashboard/inbox",
    source: "harness",
  });

  await writeMemory({
    agentId: HARNESS_AGENT_ID,
    type: "summary",
    content: `Summarize job ${jobId}: ${pending.length} pending inbox items.`,
    tags: ["async-job"],
  });
}

export async function enqueueHarnessJob(
  type: HarnessAsyncJobType,
): Promise<{ jobId: string; queued: boolean }> {
  const job: HarnessJob = {
    id: randomUUID(),
    type,
    createdAt: new Date().toISOString(),
  };

  const { getHarnessQueue, isRedisAvailable } = await import("@/lib/queue");
  if (await isRedisAvailable()) {
    const queue = await getHarnessQueue();
    if (queue) {
      await queue.add(type, job, { jobId: job.id });
      return { jobId: job.id, queued: true };
    }
  }

  void runHarnessJob(job).catch((err) => {
    console.error("[Harness] Inline job failed:", err);
  });
  return { jobId: job.id, queued: false };
}
