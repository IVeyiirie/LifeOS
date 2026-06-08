import { readFile, readdir, writeFile, unlink, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  mealPresetSchema,
  createMealPresetSchema,
  type MealPreset,
  type MealType,
  type MealEntry,
} from "./schemas";
import { DEFAULT_MEAL_PRESETS } from "./catalog";
import { listFoods, createFood } from "./fs";
import { getDefaultServing } from "./servings";

function presetsDir(): string {
  return path.join(
    process.env.FITNESS_PATH ?? path.join(process.cwd(), "data", "fitness"),
    "presets",
  );
}

export async function listMealPresets(): Promise<MealPreset[]> {
  await mkdir(presetsDir(), { recursive: true });
  const files = await readdir(presetsDir());
  const out: MealPreset[] = [];
  for (const f of files.filter((x) => x.endsWith(".json"))) {
    try {
      const raw = await readFile(path.join(presetsDir(), f), "utf8");
      out.push(mealPresetSchema.parse(JSON.parse(raw)));
    } catch {
      continue;
    }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export async function createMealPreset(
  data: Omit<MealPreset, "id" | "created">,
): Promise<MealPreset> {
  const parsed = createMealPresetSchema.parse(data);
  const preset: MealPreset = mealPresetSchema.parse({
    ...parsed,
    id: randomUUID(),
    created: new Date().toISOString(),
  });
  await mkdir(presetsDir(), { recursive: true });
  await writeFile(
    path.join(presetsDir(), `${preset.id}.json`),
    JSON.stringify(preset, null, 2),
    "utf8",
  );
  return preset;
}

export async function deleteMealPreset(id: string): Promise<boolean> {
  try {
    await unlink(path.join(presetsDir(), `${id}.json`));
    return true;
  } catch {
    return false;
  }
}

export async function ensureDefaultPresets(): Promise<MealPreset[]> {
  const existing = await listMealPresets();
  if (existing.length > 0) return existing;

  const foods = await listFoods();
  const byName = new Map(foods.map((f) => [f.name, f]));
  const created: MealPreset[] = [];

  for (const template of DEFAULT_MEAL_PRESETS) {
    const items = template.itemNames
      .map((name) => {
        const food = byName.get(name);
        if (!food) return null;
        const serving = getDefaultServing(food);
        return {
          foodId: food.id,
          name: food.name,
          quantity: 1,
          calories: serving.calories,
          protein: serving.protein,
          carbs: serving.carbs,
          fat: serving.fat,
        };
      })
      .filter(Boolean) as MealPreset["items"];

    if (items.length === 0) continue;
    created.push(
      await createMealPreset({
        name: template.name,
        mealType: template.mealType,
        description: template.description,
        items,
      }),
    );
  }
  return created;
}

export function presetToMealEntries(
  preset: MealPreset,
  date: string,
): Omit<MealEntry, "id" | "created">[] {
  return preset.items.map((item) => ({
    date,
    mealType: preset.mealType,
    foodId: item.foodId,
    name: item.name,
    quantity: item.quantity,
    calories: Math.round(item.calories * item.quantity),
    protein: Math.round(item.protein * item.quantity),
    carbs: Math.round(item.carbs * item.quantity),
    fat: Math.round(item.fat * item.quantity),
    notes: preset.name,
  }));
}

export async function importCatalogFoods(): Promise<{ imported: number; skipped: number }> {
  const { FOOD_CATALOG } = await import("./catalog");
  const { randomUUID } = await import("node:crypto");
  const existing = await listFoods();
  const names = new Set(existing.map((f) => f.name));
  let imported = 0;
  let skipped = 0;

  for (const item of FOOD_CATALOG) {
    if (names.has(item.name)) {
      skipped++;
      continue;
    }
    const servings = item.servings?.map((s) => ({
      ...s,
      id: s.id ?? randomUUID(),
    }));
    await createFood({
      name: item.name,
      category: item.category,
      brand: "",
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      servingSize: 1,
      servingUnit: item.servingUnit,
      servings: servings ?? [],
      favorite: false,
    });
    imported++;
  }
  return { imported, skipped };
}

export function getRecentFoodIds(
  meals: { foodId?: string; created: string }[],
  limit = 8,
): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  const sorted = [...meals].sort((a, b) => b.created.localeCompare(a.created));
  for (const m of sorted) {
    if (!m.foodId || seen.has(m.foodId)) continue;
    seen.add(m.foodId);
    ids.push(m.foodId);
    if (ids.length >= limit) break;
  }
  return ids;
}

export function groupMealsByType<T extends { mealType: MealType }>(
  meals: T[],
): Record<MealType, T[]> {
  return {
    breakfast: meals.filter((m) => m.mealType === "breakfast"),
    lunch: meals.filter((m) => m.mealType === "lunch"),
    dinner: meals.filter((m) => m.mealType === "dinner"),
    snack: meals.filter((m) => m.mealType === "snack"),
  };
}
