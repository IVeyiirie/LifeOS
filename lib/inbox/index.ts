import { slugifyNoteTitle } from "@/lib/notes/wikilinks";
import { writeNoteFile } from "@/lib/notes/fs";
import { createTask } from "@/lib/tasks/fs";
import { readGoal, writeGoal } from "@/lib/goals/fs";
import {
  createInboxItem,
  deleteInboxItem,
  getPendingInboxCount,
  listInboxItems,
  readInboxItem,
  updateInboxItem,
} from "./fs";
import type { InboxItem } from "./schemas";

export { createInboxItem, listInboxItems, readInboxItem, getPendingInboxCount };

export async function triageInboxItem(
  id: string,
  action: "note" | "task" | "goal" | "dismiss",
  goalSlug?: string,
): Promise<{ item: InboxItem; result?: { type: string; id: string; href: string } }> {
  const item = readInboxItem(id);
  if (!item) throw new Error("Inbox item not found");

  if (action === "dismiss") {
    const updated = updateInboxItem(id, { status: "dismissed" })!;
    return { item: updated };
  }

  if (action === "note") {
    const title = item.text.slice(0, 80).trim() || "Captured thought";
    const slug = slugifyNoteTitle(title);
    const content = `# ${title}\n\n${item.text}`;
    await writeNoteFile(slug, content);
    const updated = updateInboxItem(id, {
      status: "triaged",
      triagedTo: { type: "note", id: slug, label: title },
    })!;
    return { item: updated, result: { type: "note", id: slug, href: `/dashboard/notes/${slug}` } };
  }

  if (action === "task") {
    const task = await createTask({ title: item.text.slice(0, 300), priority: "medium" });
    const updated = updateInboxItem(id, {
      status: "triaged",
      triagedTo: { type: "task", id: task.id, label: task.title },
    })!;
    return { item: updated, result: { type: "task", id: task.id, href: "/dashboard/tasks" } };
  }

  if (action === "goal") {
    if (!goalSlug) throw new Error("goalSlug required");
    const goal = await readGoal(goalSlug);
    if (!goal) throw new Error("Goal not found");
    const milestone = {
      id: `inbox-${Date.now()}`,
      title: item.text.slice(0, 200),
      completed: false,
    };
    await writeGoal({
      ...goal,
      milestones: [...goal.milestones, milestone],
    });
    const updated = updateInboxItem(id, {
      status: "triaged",
      triagedTo: { type: "goal", id: goalSlug, label: goal.title },
    })!;
    return { item: updated, result: { type: "goal", id: goalSlug, href: `/dashboard/goals/${goalSlug}` } };
  }

  throw new Error("Unknown triage action");
}

export function clearTriagedItems(): number {
  const triaged = listInboxItems("triaged");
  let n = 0;
  for (const item of triaged) {
    if (deleteInboxItem(item.id)) n++;
  }
  return n;
}
