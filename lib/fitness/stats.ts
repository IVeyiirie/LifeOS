import type { MealEntry, WeightLog } from "./schemas";
import { readFitnessSettings } from "./fs";

export type DailyNutritionTotals = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export function sumMealEntries(entries: MealEntry[]): DailyNutritionTotals {
  return entries.reduce(
    (acc, e) => ({
      calories: acc.calories + e.calories,
      protein: acc.protein + e.protein,
      carbs: acc.carbs + e.carbs,
      fat: acc.fat + e.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

export async function getDailyNutrition(date: string, entries: MealEntry[]) {
  const settings = await readFitnessSettings();
  const totals = sumMealEntries(entries.filter((e) => e.date === date));
  return {
    date,
    totals,
    calorieTarget: settings.calorieTarget,
    proteinTargetG: settings.proteinTargetG,
    calorieRemaining: settings.calorieTarget - totals.calories,
    proteinRemaining: settings.proteinTargetG - totals.protein,
  };
}

export function getLatestWeight(logs: WeightLog[]): WeightLog | null {
  if (logs.length === 0) return null;
  return [...logs].sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
}

export function weightProgressToTarget(
  latest: WeightLog | null,
  targetKg: number,
): { current: number | null; remaining: number | null } {
  if (!latest) return { current: null, remaining: null };
  return {
    current: latest.weightKg,
    remaining: Math.max(0, targetKg - latest.weightKg),
  };
}

export async function getWeekNutrition(
  endDate: string,
  allEntries: MealEntry[],
  days = 7,
): Promise<
  { date: string; calories: number; protein: number; target: number }[]
> {
  const settings = await readFitnessSettings();
  const out: { date: string; calories: number; protein: number; target: number }[] = [];
  const end = new Date(`${endDate}T12:00:00`);

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    const date = d.toISOString().split("T")[0]!;
    const dayEntries = allEntries.filter((e) => e.date === date);
    const totals = sumMealEntries(dayEntries);
    out.push({
      date,
      calories: totals.calories,
      protein: totals.protein,
      target: settings.calorieTarget,
    });
  }
  return out;
}
