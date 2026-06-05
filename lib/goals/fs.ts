import {
  mkdir,
  readdir,
  readFile,
  writeFile,
  unlink,
} from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { goalSlugSchema, type Goal, type Milestone } from "./schemas";

function getGoalsRoot(): string {
  return process.env.GOALS_PATH ?? path.join(process.cwd(), "data", "goals");
}

function goalFilePath(slug: string): string {
  return path.join(getGoalsRoot(), `${slug}.json`);
}

async function ensureDir(): Promise<void> {
  await mkdir(getGoalsRoot(), { recursive: true });
}

export async function listGoals(): Promise<Goal[]> {
  await ensureDir();
  const files = await readdir(getGoalsRoot());
  const goals: Goal[] = [];

  for (const file of files.filter((f) => f.endsWith(".json"))) {
    const slug = file.replace(/\.json$/, "");
    if (!goalSlugSchema.safeParse(slug).success) continue;
    try {
      const raw = await readFile(goalFilePath(slug), "utf8");
      goals.push(JSON.parse(raw) as Goal);
    } catch {
      continue;
    }
  }

  return goals.sort((a, b) => (b.updated ?? "").localeCompare(a.updated ?? ""));
}

export async function readGoal(slug: string): Promise<Goal | null> {
  if (!goalSlugSchema.safeParse(slug).success) return null;
  try {
    const raw = await readFile(goalFilePath(slug), "utf8");
    return JSON.parse(raw) as Goal;
  } catch {
    return null;
  }
}

export async function writeGoal(goal: Goal): Promise<Goal> {
  await ensureDir();
  const updated = { ...goal, updated: new Date().toISOString() };
  await writeFile(goalFilePath(goal.slug), JSON.stringify(updated, null, 2), "utf8");
  return updated;
}

export async function createGoal(
  data: Omit<Goal, "created" | "updated" | "milestones" | "linkedNotes" | "status"> & {
    milestones?: Milestone[];
    linkedNotes?: string[];
    status?: Goal["status"];
  },
): Promise<Goal> {
  const goal: Goal = {
    ...data,
    status: data.status ?? "active",
    milestones: data.milestones ?? [],
    linkedNotes: data.linkedNotes ?? [],
    linkedHabits: data.linkedHabits ?? [],
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
  };
  return writeGoal(goal);
}

export async function deleteGoal(slug: string): Promise<boolean> {
  try {
    await unlink(goalFilePath(slug));
    return true;
  } catch {
    return false;
  }
}

export function newMilestone(title: string, dueDate?: string): Milestone {
  return {
    id: crypto.randomUUID(),
    title,
    completed: false,
    dueDate,
  };
}
