import {
  mkdir,
  readdir,
  readFile,
  writeFile,
  unlink,
} from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import {
  createExerciseSchema,
  createFoodSchema,
  createMealEntrySchema,
  createWeightLogSchema,
  createWorkoutLogSchema,
  exerciseSchema,
  fitnessSettingsSchema,
  foodItemSchema,
  mealEntrySchema,
  weightLogSchema,
  workoutLogSchema,
  type Exercise,
  type FitnessSettings,
  type FoodItem,
  type MealEntry,
  type WeightLog,
  type WorkoutLog,
} from "./schemas";
import { normalizeFood, syncFoodDefaultFromServing } from "./servings";

function fitnessRoot(): string {
  return process.env.FITNESS_PATH ?? path.join(process.cwd(), "data", "fitness");
}

function subdir(name: string): string {
  return path.join(fitnessRoot(), name);
}

async function ensureSub(name: string): Promise<void> {
  await mkdir(subdir(name), { recursive: true });
}

async function readJsonDir<T>(folder: string): Promise<T[]> {
  await ensureSub(folder);
  const files = await readdir(subdir(folder));
  const items: T[] = [];
  for (const file of files.filter((f) => f.endsWith(".json"))) {
    try {
      const raw = await readFile(path.join(subdir(folder), file), "utf8");
      items.push(JSON.parse(raw) as T);
    } catch {
      continue;
    }
  }
  return items;
}

// ─── Settings ────────────────────────────────────────────

const DEFAULT_SETTINGS: FitnessSettings = {
  calorieTarget: 2800,
  proteinTargetG: 120,
  goalSlug: "achieve-60kg",
  targetWeightKg: 60,
};

export async function readFitnessSettings(): Promise<FitnessSettings> {
  await mkdir(fitnessRoot(), { recursive: true });
  const file = path.join(fitnessRoot(), "settings.json");
  try {
    const raw = await readFile(file, "utf8");
    return fitnessSettingsSchema.parse(JSON.parse(raw));
  } catch {
    await writeFile(file, JSON.stringify(DEFAULT_SETTINGS, null, 2), "utf8");
    return DEFAULT_SETTINGS;
  }
}

export async function writeFitnessSettings(
  patch: Partial<FitnessSettings>,
): Promise<FitnessSettings> {
  const current = await readFitnessSettings();
  const next = fitnessSettingsSchema.parse({ ...current, ...patch });
  await mkdir(fitnessRoot(), { recursive: true });
  await writeFile(
    path.join(fitnessRoot(), "settings.json"),
    JSON.stringify(next, null, 2),
    "utf8",
  );
  return next;
}

// ─── Foods ───────────────────────────────────────────────

export async function listFoods(): Promise<FoodItem[]> {
  const foods = await readJsonDir<FoodItem>("foods");
  return foods
    .map((f) => normalizeFood(foodItemSchema.parse(f)))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function readFood(id: string): Promise<FoodItem | null> {
  try {
    const raw = await readFile(path.join(subdir("foods"), `${id}.json`), "utf8");
    return normalizeFood(foodItemSchema.parse(JSON.parse(raw)));
  } catch {
    return null;
  }
}

function prepareFood(data: z.infer<typeof createFoodSchema>, id: string, created: string): FoodItem {
  const parsed = createFoodSchema.parse(data);
  const now = new Date().toISOString();
  let food = foodItemSchema.parse({
    ...parsed,
    id,
    created,
    updated: now,
  });
  food = normalizeFood(food);
  if (parsed.servings && parsed.servings.length > 0) {
    food = syncFoodDefaultFromServing(food);
  }
  return food;
}

export async function createFood(
  data: z.infer<typeof createFoodSchema>,
): Promise<FoodItem> {
  const now = new Date().toISOString();
  const food = prepareFood(data, randomUUID(), now);
  await ensureSub("foods");
  await writeFile(
    path.join(subdir("foods"), `${food.id}.json`),
    JSON.stringify(food, null, 2),
    "utf8",
  );
  return food;
}

export async function deleteFood(id: string): Promise<boolean> {
  try {
    await unlink(path.join(subdir("foods"), `${id}.json`));
    return true;
  } catch {
    return false;
  }
}

export async function updateFood(
  id: string,
  patch: Partial<Omit<FoodItem, "id" | "created">>,
): Promise<FoodItem | null> {
  const existing = await readFood(id);
  if (!existing) return null;
  let updated = foodItemSchema.parse({
    ...existing,
    ...patch,
    id,
    updated: new Date().toISOString(),
  });
  updated = normalizeFood(updated);
  if (patch.servings && patch.servings.length > 0) {
    updated = syncFoodDefaultFromServing(updated);
  }
  await writeFile(
    path.join(subdir("foods"), `${id}.json`),
    JSON.stringify(updated, null, 2),
    "utf8",
  );
  return updated;
}

// ─── Exercises ───────────────────────────────────────────

export async function listExercises(): Promise<Exercise[]> {
  const items = await readJsonDir<Exercise>("exercises");
  return items
    .map((e) => exerciseSchema.parse(e))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function createExercise(
  data: z.infer<typeof createExerciseSchema>,
): Promise<Exercise> {
  const parsed = createExerciseSchema.parse(data);
  const now = new Date().toISOString();
  const exercise: Exercise = exerciseSchema.parse({
    ...parsed,
    id: randomUUID(),
    created: now,
    updated: now,
  });
  await ensureSub("exercises");
  await writeFile(
    path.join(subdir("exercises"), `${exercise.id}.json`),
    JSON.stringify(exercise, null, 2),
    "utf8",
  );
  return exercise;
}

export async function deleteExercise(id: string): Promise<boolean> {
  try {
    await unlink(path.join(subdir("exercises"), `${id}.json`));
    return true;
  } catch {
    return false;
  }
}

// ─── Meal logs ───────────────────────────────────────────

export async function listMealEntries(date?: string): Promise<MealEntry[]> {
  const entries = await readJsonDir<MealEntry>("meal-logs");
  const parsed = entries.map((e) => mealEntrySchema.parse(e));
  if (date) return parsed.filter((e) => e.date === date);
  return parsed.sort((a, b) => b.created.localeCompare(a.created));
}

export async function createMealEntry(
  data: z.infer<typeof createMealEntrySchema>,
): Promise<MealEntry> {
  const parsed = createMealEntrySchema.parse(data);
  const entry: MealEntry = mealEntrySchema.parse({
    ...parsed,
    id: randomUUID(),
    created: new Date().toISOString(),
  });
  await ensureSub("meal-logs");
  await writeFile(
    path.join(subdir("meal-logs"), `${entry.id}.json`),
    JSON.stringify(entry, null, 2),
    "utf8",
  );
  return entry;
}

export async function createMealEntriesBatch(
  entries: z.infer<typeof createMealEntrySchema>[],
): Promise<MealEntry[]> {
  const out: MealEntry[] = [];
  for (const data of entries.slice(0, 20)) {
    out.push(await createMealEntry(data));
  }
  return out;
}

export async function deleteMealEntry(id: string): Promise<boolean> {
  try {
    await unlink(path.join(subdir("meal-logs"), `${id}.json`));
    return true;
  } catch {
    return false;
  }
}

// ─── Workout logs ────────────────────────────────────────

export async function listWorkoutLogs(date?: string): Promise<WorkoutLog[]> {
  const logs = await readJsonDir<WorkoutLog>("workouts");
  const parsed = logs.map((w) => workoutLogSchema.parse(w));
  if (date) return parsed.filter((w) => w.date === date);
  return parsed.sort((a, b) => b.created.localeCompare(a.created));
}

export async function createWorkoutLog(
  data: z.infer<typeof createWorkoutLogSchema>,
): Promise<WorkoutLog> {
  const parsed = createWorkoutLogSchema.parse(data);
  const log: WorkoutLog = workoutLogSchema.parse({
    ...parsed,
    id: randomUUID(),
    created: new Date().toISOString(),
  });
  await ensureSub("workouts");
  await writeFile(
    path.join(subdir("workouts"), `${log.id}.json`),
    JSON.stringify(log, null, 2),
    "utf8",
  );
  return log;
}

export async function deleteWorkoutLog(id: string): Promise<boolean> {
  try {
    await unlink(path.join(subdir("workouts"), `${id}.json`));
    return true;
  } catch {
    return false;
  }
}

// ─── Weight logs ─────────────────────────────────────────

export async function listWeightLogs(limit = 30): Promise<WeightLog[]> {
  const logs = await readJsonDir<WeightLog>("weight");
  return logs
    .map((w) => weightLogSchema.parse(w))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
}

export async function createWeightLog(
  data: z.infer<typeof createWeightLogSchema>,
): Promise<WeightLog> {
  const parsed = createWeightLogSchema.parse(data);
  const log: WeightLog = weightLogSchema.parse({
    ...parsed,
    id: randomUUID(),
    created: new Date().toISOString(),
  });
  await ensureSub("weight");
  await writeFile(
    path.join(subdir("weight"), `${log.id}.json`),
    JSON.stringify(log, null, 2),
    "utf8",
  );
  return log;
}

export async function deleteWeightLog(id: string): Promise<boolean> {
  try {
    await unlink(path.join(subdir("weight"), `${id}.json`));
    return true;
  } catch {
    return false;
  }
}
