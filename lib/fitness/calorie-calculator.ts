import type {
  ActivityLevel,
  CalorieCalculatorInput,
  CalorieGoal,
  CalculatorResult,
} from "./schemas";

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const GOAL_ADJUSTMENTS: Record<CalorieGoal, number> = {
  lose: -500,
  maintain: 0,
  bulk: 350,
  aggressive_bulk: 500,
};

/** Mifflin-St Jeor BMR */
export function calculateBmr(
  weightKg: number,
  heightCm: number,
  age: number,
  sex: "male" | "female",
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === "male" ? base + 5 : base - 161;
}

export function calculateTdee(bmr: number, activityLevel: ActivityLevel): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

export function calculateProteinTarget(
  weightKg: number,
  goalType: CalorieGoal,
): number {
  const gPerKg = goalType === "bulk" || goalType === "aggressive_bulk" ? 2 : 1.6;
  return Math.round(weightKg * gPerKg);
}

export function calculateCalories(input: CalorieCalculatorInput): CalculatorResult {
  const bmr = Math.round(calculateBmr(input.weightKg, input.heightCm, input.age, input.sex));
  const tdee = calculateTdee(bmr, input.activityLevel);
  const calorieTarget = Math.max(1200, tdee + GOAL_ADJUSTMENTS[input.goalType]);
  const proteinTargetG = calculateProteinTarget(input.weightKg, input.goalType);

  const proteinCal = proteinTargetG * 4;
  const remainingCal = Math.max(0, calorieTarget - proteinCal);
  const carbsG = Math.round((remainingCal * 0.55) / 4);
  const fatG = Math.round((remainingCal * 0.45) / 9);

  return {
    bmr,
    tdee,
    calorieTarget,
    proteinTargetG,
    carbsG,
    fatG,
  };
}

export const ACTIVITY_LEVELS: { id: ActivityLevel; label: string; description: string }[] = [
  { id: "sedentary", label: "Sedentary", description: "Little or no exercise" },
  { id: "light", label: "Light", description: "1–3 days/week" },
  { id: "moderate", label: "Moderate", description: "3–5 days/week" },
  { id: "active", label: "Active", description: "6–7 days/week" },
  { id: "very_active", label: "Very active", description: "Physical job + training" },
];

export const CALORIE_GOALS: { id: CalorieGoal; label: string; adjustment: string }[] = [
  { id: "lose", label: "Lose weight", adjustment: "−500 kcal" },
  { id: "maintain", label: "Maintain", adjustment: "0 kcal" },
  { id: "bulk", label: "Lean bulk", adjustment: "+350 kcal" },
  { id: "aggressive_bulk", label: "Aggressive bulk", adjustment: "+500 kcal" },
];
