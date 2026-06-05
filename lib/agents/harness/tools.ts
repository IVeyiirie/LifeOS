import { createTask } from "@/lib/tasks/fs";
import { createGoal } from "@/lib/goals/fs";
import { syncGoalToGraph } from "@/lib/goals/graph-sync";
import { readNoteFile, writeNoteFile, syncNoteStores } from "@/lib/notes";
import { markRoutineComplete } from "@/lib/day-engine/fs";
import { createInboxItem } from "@/lib/inbox/fs";
import { resolveAutoSync } from "@/lib/api/auto-sync";
import { enqueueHarnessJob } from "./jobs";
import type { HarnessActionPayload } from "./types";

function formatNoteMarkdown(title: string, content: string): string {
  const body = content.trim();
  if (body.startsWith("# ")) {
    const lines = body.split("\n");
    lines[0] = `# ${title}`;
    return lines.join("\n");
  }
  return `# ${title}\n\n${body}`;
}

function slugFromTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "goal";
}

export function describeAction(payload: HarnessActionPayload): {
  label: string;
  description: string;
} {
  switch (payload.type) {
    case "create_task":
      return {
        label: "Create task",
        description: payload.title,
      };
    case "create_goal":
      return {
        label: "Create goal",
        description: payload.title,
      };
    case "update_note_title":
      return {
        label: "Rename note",
        description: `${payload.slug} → "${payload.title}"`,
      };
    case "complete_routine":
      return {
        label: "Complete routine",
        description: payload.routineName ?? payload.routineId,
      };
    case "capture_inbox":
      return {
        label: "Capture to inbox",
        description: payload.text.slice(0, 120),
      };
    case "enqueue_async_job":
      return {
        label: "Background job",
        description:
          payload.jobType === "triage_inbox"
            ? "Triage inbox captures (async)"
            : "Summarize pending inbox (async)",
      };
  }
}

export async function executeHarnessAction(
  payload: HarnessActionPayload,
): Promise<{ ok: true; result: unknown } | { ok: false; error: string }> {
  try {
    switch (payload.type) {
      case "create_task": {
        const task = await createTask({
          title: payload.title,
          description: payload.description,
          priority: payload.priority,
          dueDate: payload.dueDate,
          goalSlug: payload.goalSlug,
          noteSlug: payload.noteSlug,
        });
        return { ok: true, result: { task } };
      }
      case "create_goal": {
        const slug = slugFromTitle(payload.title);
        const goal = await createGoal({
          title: payload.title,
          slug,
          description: payload.description ?? "",
          targetDate: payload.targetDate,
          linkedHabits: [],
          icon: "🎯",
          color: "#3B82F6",
        });
        if (resolveAutoSync()) {
          await syncGoalToGraph(goal);
        }
        return { ok: true, result: { goal } };
      }
      case "update_note_title": {
        const existing = await readNoteFile(payload.slug);
        if (!existing) return { ok: false, error: "Note not found" };
        const markdown = formatNoteMarkdown(payload.title, existing.content);
        const note = await writeNoteFile(payload.slug, markdown);
        await syncNoteStores({
          slug: note.slug,
          title: note.title,
          content: note.content,
          learningMode: false,
          autoSync: resolveAutoSync(),
        });
        return { ok: true, result: { note } };
      }
      case "complete_routine": {
        const progress = markRoutineComplete(payload.routineId);
        return { ok: true, result: { progress } };
      }
      case "capture_inbox": {
        const item = createInboxItem(payload.text);
        return { ok: true, result: { item } };
      }
      case "enqueue_async_job": {
        const { jobId, queued } = await enqueueHarnessJob(payload.jobType);
        return {
          ok: true,
          result: {
            jobId,
            queued,
            message: queued
              ? "Job queued — you'll get a notification when it's done."
              : "Job started — you'll get a notification shortly.",
          },
        };
      }
    }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Action failed",
    };
  }
}
