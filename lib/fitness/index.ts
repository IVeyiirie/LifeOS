export * from "./schemas";
export { FOOD_CATALOG, FOOD_CATEGORIES } from "./catalog";
export {
  calculateBmr,
  calculateTdee,
  calculateCalories,
  calculateProteinTarget,
  ACTIVITY_LEVELS,
  CALORIE_GOALS,
} from "./calorie-calculator";
export {
  normalizeFood,
  getFoodServings,
  getDefaultServing,
  getServingById,
  computeServingMacros,
  syncFoodDefaultFromServing,
  createServingFromMacros,
  deriveLegacyServing,
} from "./servings";
export {
  readFitnessSettings,
  writeFitnessSettings,
  listFoods,
  readFood,
  createFood,
  updateFood,
  deleteFood,
  listExercises,
  createExercise,
  deleteExercise,
  listMealEntries,
  createMealEntry,
  createMealEntriesBatch,
  deleteMealEntry,
  listWorkoutLogs,
  createWorkoutLog,
  deleteWorkoutLog,
  listWeightLogs,
  createWeightLog,
  deleteWeightLog,
} from "./fs";
export {
  listMealPresets,
  createMealPreset,
  deleteMealPreset,
  ensureDefaultPresets,
  presetToMealEntries,
  importCatalogFoods,
  getRecentFoodIds,
  groupMealsByType,
} from "./presets";
export {
  sumMealEntries,
  getDailyNutrition,
  getLatestWeight,
  weightProgressToTarget,
  getWeekNutrition,
} from "./stats";
export {
  generateFitnessCoachAdvice,
  type FitnessCoachResponse,
  type FitnessCoachSuggestion,
} from "./fitness-ai";
export { getFitnessOverview } from "./overview";
