import { createTask, readTask, writeTask } from "@/lib/tasks/fs";
import { createGoal } from "@/lib/goals/fs";
import { syncGoalToGraph } from "@/lib/goals/graph-sync";
import { readNoteFile, writeNoteFile, syncNoteStores } from "@/lib/notes";
import { markRoutineComplete } from "@/lib/day-engine/fs";
import { createInboxItem, updateInboxItem } from "@/lib/inbox/fs";
import { writeHabit, readHabit, appendLog } from "@/lib/habits/fs";
import { upsertHabit } from "@/lib/db/postgres/habits";
import { createCard } from "@/lib/flashcards";
import { todayLocalDateKey } from "@/lib/dates/local";
import { resolveAutoSync } from "@/lib/api/auto-sync";
import { enqueueHarnessJob } from "./jobs";
import { isWriteActionEnabled, refreshHarnessRegistry } from "./registry";
import { writeExtensionFile } from "./extension-loader";
import { installPackage, uninstallPackage } from "./packages";
import { HARNESS_MEMORY_PATH } from "./paths";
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
    case "complete_task":
      return {
        label: "Complete task",
        description: payload.id,
      };
    case "create_goal":
      return {
        label: "Create goal",
        description: payload.title,
      };
    case "create_habit":
      return {
        label: "Create habit",
        description: payload.title,
      };
    case "log_habit":
      return {
        label: "Log habit",
        description: `${payload.slug}${payload.completed === false ? " (skipped)" : ""}`,
      };
    case "create_note":
      return {
        label: "Create note",
        description: payload.title,
      };
    case "append_to_note":
      return {
        label: "Append to note",
        description: payload.slug,
      };
    case "create_flashcard":
      return {
        label: "Create flashcard",
        description: payload.front.slice(0, 80),
      };
    case "resolve_inbox_item":
      return {
        label: "Resolve inbox item",
        description: `${payload.id} → ${payload.status ?? "triaged"}`,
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
    case "write_extension":
      return {
        label: "Write harness extension",
        description: payload.filename,
      };
    case "reload_harness":
      return {
        label: "Reload harness",
        description: "Hot-reload tools and extensions",
      };
    case "install_package":
      return {
        label: "Install package",
        description: payload.source,
      };
    case "uninstall_package":
      return {
        label: "Uninstall package",
        description: payload.id,
      };
    case "update_memory_scratchpad":
      return {
        label: "Update MEMORY.md",
        description: payload.content.slice(0, 80),
      };
  }
}

export async function executeHarnessAction(
  payload: HarnessActionPayload,
): Promise<{ ok: true; result: unknown } | { ok: false; error: string }> {
  if (!(await isWriteActionEnabled(payload.type))) {
    return { ok: false, error: `Action "${payload.type}" is disabled in harness config` };
  }

  if (
    (payload.type === "write_extension" || payload.type === "reload_harness") &&
    process.env.NODE_ENV !== "development"
  ) {
    return { ok: false, error: "Harness self-modification is only available in development" };
  }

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
      case "complete_task": {
        const task = await readTask(payload.id);
        if (!task) return { ok: false, error: "Task not found" };
        const updated = await writeTask({
          ...task,
          completed: true,
        });
        return { ok: true, result: { task: updated } };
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
      case "create_habit": {
        const slug =
          payload.slug ??
          slugFromTitle(payload.title);
        const existing = await readHabit(slug);
        if (existing) return { ok: false, error: `Habit "${slug}" already exists` };
        const habit = await writeHabit({
          title: payload.title,
          slug,
          description: payload.description ?? "",
          frequency: payload.frequency ?? "daily",
          target: payload.target ?? 1,
          icon: payload.icon ?? "📝",
          color: payload.color ?? "#8B5CF6",
          created: new Date().toISOString(),
          updated: new Date().toISOString(),
        });
        const pgSync = await upsertHabit(habit);
        return { ok: true, result: { habit, sync: { pg: pgSync.ok } } };
      }
      case "log_habit": {
        const habit = await readHabit(payload.slug);
        if (!habit) return { ok: false, error: "Habit not found" };
        const date = payload.date ?? todayLocalDateKey();
        await appendLog(date, {
          date,
          habitSlug: payload.slug,
          completed: payload.completed ?? true,
          count: 1,
          note: payload.note ?? "",
          mood: payload.mood,
        });
        return { ok: true, result: { slug: payload.slug, date } };
      }
      case "create_note": {
        const slug = payload.slug ?? slugFromTitle(payload.title);
        const markdown = formatNoteMarkdown(payload.title, payload.content);
        const note = await writeNoteFile(slug, markdown);
        await syncNoteStores({
          slug: note.slug,
          title: note.title,
          content: note.content,
          learningMode: false,
          autoSync: resolveAutoSync(),
        });
        return { ok: true, result: { note } };
      }
      case "append_to_note": {
        const existing = await readNoteFile(payload.slug);
        if (!existing) return { ok: false, error: "Note not found" };
        const separator = payload.separator ?? "\n\n";
        const markdown = `${existing.content.trim()}${separator}${payload.content.trim()}\n`;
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
      case "create_flashcard": {
        const card = await createCard({
          front: payload.front,
          back: payload.back,
          deck: payload.deck,
          tags: payload.tags,
        });
        return { ok: true, result: { card } };
      }
      case "resolve_inbox_item": {
        const item = updateInboxItem(payload.id, {
          status: payload.status ?? "triaged",
        });
        if (!item) return { ok: false, error: "Inbox item not found" };
        return { ok: true, result: { item } };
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
      case "write_extension": {
        const result = await writeExtensionFile(payload.filename, payload.content);
        if (!result.ok) return result;
        const catalog = await refreshHarnessRegistry();
        return {
          ok: true,
          result: {
            filename: payload.filename,
            message: "Extension saved. Propose reload_harness or start a new turn to use new tools.",
            tools: catalog.readTools.filter((t) => t.source === "extension"),
          },
        };
      }
      case "reload_harness": {
        const catalog = await refreshHarnessRegistry();
        return {
          ok: true,
          result: {
            message: "Harness registry reloaded",
            readTools: catalog.readTools.filter((t) => t.enabled).map((t) => t.name),
            extensions: catalog.extensions,
          },
        };
      }
      case "install_package": {
        const result = await installPackage(payload.source, payload.skillId);
        if (!result.ok) return result;
        return {
          ok: true,
          result: {
            message: `Installed ${result.installed.map((p) => p.id).join(", ")}`,
            installed: result.installed,
          },
        };
      }
      case "uninstall_package": {
        const result = await uninstallPackage(payload.id);
        if (!result.ok) return result;
        return { ok: true, result: { message: `Uninstalled ${payload.id}` } };
      }
      case "update_memory_scratchpad": {
        const { mkdir, readFile, writeFile } = await import("node:fs/promises");
        const pathMod = await import("node:path");
        await mkdir(pathMod.dirname(HARNESS_MEMORY_PATH), { recursive: true });
        const mode = payload.mode ?? "append";
        let content = payload.content;
        if (mode === "append") {
          try {
            const existing = await readFile(HARNESS_MEMORY_PATH, "utf8");
            content = `${existing.trim()}\n\n${payload.content.trim()}\n`;
          } catch {
            content = `# Agent memory scratchpad\n\n${payload.content.trim()}\n`;
          }
        }
        await writeFile(HARNESS_MEMORY_PATH, content, "utf8");
        return { ok: true, result: { path: "data/harness/MEMORY.md" } };
      }
    }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Action failed",
    };
  }
}
