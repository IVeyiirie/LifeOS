import { mkdir, readdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import type { Routine, RoutineStep } from "./schemas";

const ROUTINES_DIR = path.join(process.cwd(), "data", "routines");

async function ensureDir() {
  await mkdir(ROUTINES_DIR, { recursive: true });
}

export async function listRoutines(): Promise<Routine[]> {
  await ensureDir();
  try {
    const files = await readdir(ROUTINES_DIR);
    const routines: Routine[] = [];
    for (const f of files.filter((x) => x.endsWith(".json"))) {
      try {
        routines.push(JSON.parse(await readFile(path.join(ROUTINES_DIR, f), "utf8")) as Routine);
      } catch {
        continue;
      }
    }
    return routines.sort((a, b) => a.name.localeCompare(b.name));
  } catch {
    return [];
  }
}

export async function readRoutine(id: string): Promise<Routine | null> {
  try {
    return JSON.parse(await readFile(path.join(ROUTINES_DIR, `${id}.json`), "utf8")) as Routine;
  } catch {
    return null;
  }
}

export async function writeRoutine(routine: Routine): Promise<Routine> {
  await ensureDir();
  const updated = { ...routine, updated: new Date().toISOString() };
  await writeFile(path.join(ROUTINES_DIR, `${routine.id}.json`), JSON.stringify(updated, null, 2), "utf8");
  return updated;
}

export async function createRoutine(data: {
  name: string;
  icon?: string;
  schedule?: Routine["schedule"];
  steps?: RoutineStep[];
}): Promise<Routine> {
  const routine: Routine = {
    id: crypto.randomUUID(),
    name: data.name,
    icon: data.icon ?? "☀️",
    schedule: data.schedule ?? "custom",
    steps: data.steps ?? [],
    enabled: true,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
  };
  return writeRoutine(routine);
}

export async function deleteRoutine(id: string): Promise<boolean> {
  try {
    await unlink(path.join(ROUTINES_DIR, `${id}.json`));
    return true;
  } catch {
    return false;
  }
}

export async function seedDefaultRoutines(): Promise<void> {
  const existing = await listRoutines();
  if (existing.length > 0) return;

  await createRoutine({
    name: "Morning Routine",
    icon: "☀️",
    schedule: "morning",
    steps: [
      { type: "review", subtype: "daily" },
      { type: "journal", templateId: "daily-journal" },
      { type: "link", href: "/dashboard/habits", label: "Log habits" },
    ],
  });

  await createRoutine({
    name: "Evening Wind-down",
    icon: "🌙",
    schedule: "evening",
    steps: [
      { type: "review", subtype: "flashcards" },
      { type: "journal", templateId: "daily-journal" },
      { type: "link", href: "/dashboard/tasks", label: "Review tasks" },
    ],
  });
}
