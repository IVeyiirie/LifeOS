import {
  mkdir,
  readdir,
  readFile,
  writeFile,
  unlink,
} from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import type { Task } from "./schemas";

function getTasksRoot(): string {
  return process.env.TASKS_PATH ?? path.join(process.cwd(), "data", "tasks");
}

function taskFilePath(id: string): string {
  return path.join(getTasksRoot(), `${id}.json`);
}

async function ensureDir(): Promise<void> {
  await mkdir(getTasksRoot(), { recursive: true });
}

export async function listTasks(): Promise<Task[]> {
  await ensureDir();
  const files = await readdir(getTasksRoot());
  const tasks: Task[] = [];

  for (const file of files.filter((f) => f.endsWith(".json"))) {
    try {
      const raw = await readFile(path.join(getTasksRoot(), file), "utf8");
      tasks.push(JSON.parse(raw) as Task);
    } catch {
      continue;
    }
  }

  return tasks.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return (b.updated ?? "").localeCompare(a.updated ?? "");
  });
}

export async function readTask(id: string): Promise<Task | null> {
  try {
    const raw = await readFile(taskFilePath(id), "utf8");
    return JSON.parse(raw) as Task;
  } catch {
    return null;
  }
}

export async function writeTask(task: Task): Promise<Task> {
  await ensureDir();
  const updated = { ...task, updated: new Date().toISOString() };
  await writeFile(taskFilePath(task.id), JSON.stringify(updated, null, 2), "utf8");
  return updated;
}

export async function createTask(
  data: {
    title: string;
    description?: string;
    priority?: Task["priority"];
    dueDate?: string;
    goalSlug?: string;
    noteSlug?: string;
    completed?: boolean;
  },
): Promise<Task> {
  const task: Task = {
    id: crypto.randomUUID(),
    title: data.title,
    description: data.description ?? "",
    completed: data.completed ?? false,
    priority: data.priority ?? "medium",
    dueDate: data.dueDate,
    goalSlug: data.goalSlug,
    noteSlug: data.noteSlug,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
  };
  return writeTask(task);
}

export async function deleteTask(id: string): Promise<boolean> {
  try {
    await unlink(taskFilePath(id));
    return true;
  } catch {
    return false;
  }
}
