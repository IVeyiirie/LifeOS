import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { todayLocalDateKey } from "@/lib/dates/local";
import { dayProgressSchema, type DayProgress } from "./schemas";

const DAY_DIR = path.join(process.cwd(), "data", "day-engine");

function ensureDir() {
  if (!existsSync(DAY_DIR)) mkdirSync(DAY_DIR, { recursive: true });
}

function todayKey(): string {
  return todayLocalDateKey();
}

function filePath(date: string) {
  return path.join(DAY_DIR, `${date}.json`);
}

export function readDayProgress(date = todayKey()): DayProgress {
  ensureDir();
  const fp = filePath(date);
  if (!existsSync(fp)) {
    return { date, completedRoutineIds: [] };
  }
  try {
    const raw = JSON.parse(readFileSync(fp, "utf-8"));
    return dayProgressSchema.parse(raw);
  } catch {
    return { date, completedRoutineIds: [] };
  }
}

export function writeDayProgress(progress: DayProgress): DayProgress {
  ensureDir();
  writeFileSync(filePath(progress.date), JSON.stringify(progress, null, 2), "utf-8");
  return progress;
}

export function markRoutineComplete(routineId: string, date = todayKey()): DayProgress {
  const progress = readDayProgress(date);
  if (!progress.completedRoutineIds.includes(routineId)) {
    progress.completedRoutineIds.push(routineId);
  }
  progress.lastCheckAt = new Date().toISOString();
  return writeDayProgress(progress);
}
