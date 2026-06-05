import { parseChecklists } from "@/lib/notes/checklists";
import { createTask, listTasks } from "@/lib/tasks/fs";

export async function syncChecklistsToTasks(
  noteSlug: string,
  content: string,
): Promise<{ created: number; skipped: number }> {
  const items = parseChecklists(content).filter((i) => !i.completed);
  const existing = await listTasks();
  const existingTexts = new Set(
    existing.filter((t) => t.noteSlug === noteSlug).map((t) => t.title.toLowerCase()),
  );

  let created = 0;
  let skipped = 0;

  for (const item of items) {
    if (existingTexts.has(item.text.toLowerCase())) {
      skipped++;
      continue;
    }
    await createTask({ title: item.text, noteSlug, priority: "medium" });
    created++;
  }

  return { created, skipped };
}
