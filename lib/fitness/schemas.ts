import { z } from "zod";

export const mealTypeSchema = z.enum(["breakfast", "lunch", "dinner", "snack"]);
export type MealType = z.infer<typeof mealTypeSchema>;

export const exerciseTypeSchema = z.enum(["strength", "cardio", "flexibility", "other"]);
export type ExerciseType = z.infer<typeof exerciseTypeSchema>;

export const foodCategorySchema = z.enum([
  "protein",
  "dairy",
  "carbs",
  "fats",
  "fruits",
  "vegetables",
  "snacks",
  "drinks",
  "meals",
  "other",
]);
export type FoodCategory = z.infer<typeof foodCategorySchema>;

export const foodServingSchema = z.object({
  id: z.string(),
  label: z.string().min(1).max(120),
  amount: z.number().min(0).default(1),
  unit: z.string().default("serving"),
  calories: z.number().min(0),
  protein: z.number().min(0).default(0),
  carbs: z.number().min(0).default(0),
  fat: z.number().min(0).default(0),
  isDefault: z.boolean().optional(),
});

export type FoodServing = z.infer<typeof foodServingSchema>;

export const foodItemSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(200),
  brand: z.string().default(""),
  category: foodCategorySchema.default("other"),
  calories: z.number().min(0),
  protein: z.number().min(0).default(0),
  carbs: z.number().min(0).default(0),
  fat: z.number().min(0).default(0),
  servingSize: z.number().min(0).default(1),
  servingUnit: z.string().default("serving"),
  servings: z.array(foodServingSchema).default([]),
  favorite: z.boolean().default(false),
  created: z.string(),
  updated: z.string(),
});

export type FoodItem = z.infer<typeof foodItemSchema>;

export const createFoodSchema = foodItemSchema.omit({
  id: true,
  created: true,
  updated: true,
});

export const mealEntrySchema = z.object({
  id: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealType: mealTypeSchema,
  foodId: z.string().optional(),
  name: z.string().min(1).max(200),
  quantity: z.number().min(0.01).default(1),
  servingId: z.string().optional(),
  servingLabel: z.string().optional(),
  calories: z.number().min(0),
  protein: z.number().min(0).default(0),
  carbs: z.number().min(0).default(0),
  fat: z.number().min(0).default(0),
  notes: z.string().default(""),
  created: z.string(),
});

export type MealEntry = z.infer<typeof mealEntrySchema>;

export const createMealEntrySchema = mealEntrySchema.omit({
  id: true,
  created: true,
});

export const exerciseSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(200),
  muscleGroup: z.string().default(""),
  type: exerciseTypeSchema.default("strength"),
  defaultSets: z.number().int().min(0).optional(),
  defaultReps: z.number().int().min(0).optional(),
  defaultDurationMin: z.number().min(0).optional(),
  caloriesPerMin: z.number().min(0).optional(),
  notes: z.string().default(""),
  created: z.string(),
  updated: z.string(),
});

export type Exercise = z.infer<typeof exerciseSchema>;

export const createExerciseSchema = exerciseSchema.omit({
  id: true,
  created: true,
  updated: true,
});

export const workoutLogSchema = z.object({
  id: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  exerciseId: z.string().optional(),
  exerciseName: z.string().min(1).max(200),
  sets: z.number().int().min(0).optional(),
  reps: z.number().int().min(0).optional(),
  durationMin: z.number().min(0).optional(),
  weightKg: z.number().min(0).optional(),
  caloriesBurned: z.number().min(0).optional(),
  notes: z.string().default(""),
  created: z.string(),
});

export type WorkoutLog = z.infer<typeof workoutLogSchema>;

export const createWorkoutLogSchema = workoutLogSchema.omit({
  id: true,
  created: true,
});

export const weightLogSchema = z.object({
  id: z.string(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weightKg: z.number().min(20).max(300),
  notes: z.string().default(""),
  created: z.string(),
});

export type WeightLog = z.infer<typeof weightLogSchema>;

export const createWeightLogSchema = weightLogSchema.omit({
  id: true,
  created: true,
});

export const activityLevelSchema = z.enum([
  "sedentary",
  "light",
  "moderate",
  "active",
  "very_active",
]);
export type ActivityLevel = z.infer<typeof activityLevelSchema>;

export const calorieGoalSchema = z.enum([
  "lose",
  "maintain",
  "bulk",
  "aggressive_bulk",
]);
export type CalorieGoal = z.infer<typeof calorieGoalSchema>;

export const sexSchema = z.enum(["male", "female"]);
export type Sex = z.infer<typeof sexSchema>;

export const calculatorResultSchema = z.object({
  bmr: z.number(),
  tdee: z.number(),
  calorieTarget: z.number(),
  proteinTargetG: z.number(),
  carbsG: z.number().optional(),
  fatG: z.number().optional(),
});

export type CalculatorResult = z.infer<typeof calculatorResultSchema>;

export const fitnessSettingsSchema = z.object({
  calorieTarget: z.number().min(500).default(2800),
  proteinTargetG: z.number().min(0).default(120),
  goalSlug: z.string().optional(),
  targetWeightKg: z.number().min(20).max(300).optional(),
  age: z.number().int().min(10).max(120).optional(),
  sex: sexSchema.optional(),
  heightCm: z.number().min(100).max(250).optional(),
  weightKg: z.number().min(30).max(300).optional(),
  activityLevel: activityLevelSchema.optional(),
  goalType: calorieGoalSchema.optional(),
  calculatorResult: calculatorResultSchema.optional(),
});

export type FitnessSettings = z.infer<typeof fitnessSettingsSchema>;

export const calorieCalculatorInputSchema = z.object({
  age: z.number().int().min(10).max(120),
  sex: sexSchema,
  heightCm: z.number().min(100).max(250),
  weightKg: z.number().min(30).max(300),
  activityLevel: activityLevelSchema,
  goalType: calorieGoalSchema,
});

export type CalorieCalculatorInput = z.infer<typeof calorieCalculatorInputSchema>;

export const mealPresetItemSchema = z.object({
  foodId: z.string().optional(),
  name: z.string().min(1),
  quantity: z.number().min(0.01).default(1),
  calories: z.number().min(0),
  protein: z.number().min(0).default(0),
  carbs: z.number().min(0).default(0),
  fat: z.number().min(0).default(0),
});

export const mealPresetSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(120),
  mealType: mealTypeSchema,
  description: z.string().default(""),
  items: z.array(mealPresetItemSchema).min(1),
  created: z.string(),
});

export type MealPreset = z.infer<typeof mealPresetSchema>;
export type MealPresetItem = z.infer<typeof mealPresetItemSchema>;

export const createMealPresetSchema = mealPresetSchema.omit({
  id: true,
  created: true,
});
