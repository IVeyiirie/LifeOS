import { readFitnessSettings } from "./fs";
import {
  ensureDefaultPresets,
  getRecentFoodIds,
  importCatalogFoods,
  listMealPresets,
} from "./presets";
import {
  getDailyNutrition,
  getLatestWeight,
  getWeekNutrition,
  weightProgressToTarget,
} from "./stats";
import {
  listExercises,
  listFoods,
  listMealEntries,
  listWeightLogs,
  listWorkoutLogs,
} from "./fs";

export async function getFitnessOverview(date: string) {
  await importCatalogFoods();
  await ensureDefaultPresets();

  const settings = await readFitnessSettings();
  const allMeals = await listMealEntries();
  const meals = allMeals.filter((m) => m.date === date);
  const [workouts, weights, foods, exercises, presets] = await Promise.all([
    listWorkoutLogs(date),
    listWeightLogs(14),
    listFoods(),
    listExercises(),
    listMealPresets(),
  ]);

  const nutrition = await getDailyNutrition(date, allMeals);
  const week = await getWeekNutrition(date, allMeals);
  const latestWeight = getLatestWeight(weights);
  const weightProgress = weightProgressToTarget(
    latestWeight,
    settings.targetWeightKg ?? 60,
  );
  const recentFoodIds = getRecentFoodIds(allMeals);
  const mealsByType = {
    breakfast: meals.filter((m) => m.mealType === "breakfast"),
    lunch: meals.filter((m) => m.mealType === "lunch"),
    dinner: meals.filter((m) => m.mealType === "dinner"),
    snack: meals.filter((m) => m.mealType === "snack"),
  };

  return {
    date,
    settings,
    nutrition,
    week,
    meals,
    mealsByType,
    workouts,
    weightLogs: weights,
    latestWeight,
    weightProgress,
    foods,
    exercises,
    presets,
    recentFoodIds,
  };
}
