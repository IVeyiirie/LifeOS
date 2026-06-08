import { chatComplete } from "@/lib/ai/deepseek";
import { readGoal } from "@/lib/goals/fs";
import {
  listFoods,
  listMealEntries,
  listWeightLogs,
  readFitnessSettings,
} from "./fs";
import { getDailyNutrition, getLatestWeight, sumMealEntries } from "./stats";
import type { FoodItem, MealType } from "./schemas";

export type FitnessCoachSuggestion = {
  id: string;
  label: string;
  detail: string;
  mealType?: MealType;
  foodIds?: string[];
  caloriesEstimate?: number;
};

export type FitnessCoachResponse = {
  summary: string;
  suggestions: FitnessCoachSuggestion[];
  tip: string;
};

export async function generateFitnessCoachAdvice(
  date: string,
  userQuestion?: string,
): Promise<FitnessCoachResponse> {
  const settings = await readFitnessSettings();
  const [meals, allRecentMeals, weights, foods, goal] = await Promise.all([
    listMealEntries(date),
    listMealEntries(),
    listWeightLogs(14),
    listFoods(),
    settings.goalSlug ? readGoal(settings.goalSlug) : null,
  ]);

  const nutrition = await getDailyNutrition(date, meals);
  const latestWeight = getLatestWeight(weights);
  const weekMeals = allRecentMeals.filter((m) => {
    const d = new Date(m.date);
    const cutoff = new Date(date);
    cutoff.setDate(cutoff.getDate() - 7);
    return d >= cutoff;
  });
  const weekTotals = sumMealEntries(weekMeals);

  const context = {
    date,
    goal: goal
      ? { title: goal.title, targetDate: goal.targetDate, description: goal.description }
      : null,
    settings,
    today: nutrition,
    weightKg: latestWeight?.weightKg ?? null,
    targetWeightKg: settings.targetWeightKg ?? 60,
    weekAvgCalories: weekMeals.length ? Math.round(weekTotals.calories / 7) : 0,
    foodCount: foods.length,
    topFoods: foods.slice(0, 15).map((f) => ({
      id: f.id,
      name: f.name,
      calories: f.calories,
      protein: f.protein,
      category: f.category,
    })),
    mealsLoggedToday: meals.length,
  };

  const prompt = userQuestion?.trim()
    ? `User question: ${userQuestion}\n\nContext:\n${JSON.stringify(context, null, 2)}`
    : `Generate fitness coaching for today based on context:\n${JSON.stringify(context, null, 2)}`;

  const raw = await chatComplete([
    {
      role: "system",
      content: `You are a bulking/fitness coach inside Life OS. User goal: reach 60kg by summer (lean mass gain).
Respond ONLY with valid JSON:
{
  "summary": "2-3 sentences on today's nutrition status and what to do next",
  "suggestions": [
    {
      "id": "unique-id",
      "label": "Short action label",
      "detail": "One line why",
      "mealType": "breakfast|lunch|dinner|snack",
      "foodIds": ["uuid from topFoods if applicable"],
      "caloriesEstimate": number
    }
  ],
  "tip": "One practical tip"
}
Provide 3-5 suggestions. Prefer foods from topFoods by id when recommending specific items.
If calories remaining > 400, suggest calorie-dense options. If protein low, suggest protein foods.`,
    },
    { role: "user", content: prompt },
  ]);

  try {
    const parsed = JSON.parse(raw ?? "{}") as FitnessCoachResponse;
    if (!parsed.summary || !Array.isArray(parsed.suggestions)) {
      throw new Error("invalid shape");
    }
    return parsed;
  } catch {
    return fallbackCoach(nutrition, foods, userQuestion);
  }
}

function fallbackCoach(
  nutrition: Awaited<ReturnType<typeof getDailyNutrition>>,
  foods: FoodItem[],
  userQuestion?: string,
): FitnessCoachResponse {
  const remaining = nutrition.calorieRemaining;
  const suggestions: FitnessCoachSuggestion[] = [];

  if (remaining > 300) {
    const dense = foods.find((f) => f.name.includes("Peanut") || f.name.includes("Mass"));
    if (dense) {
      suggestions.push({
        id: "snack-calorie",
        label: `Add ${dense.name}`,
        detail: `${remaining} kcal left today — calorie-dense snack helps your surplus.`,
        mealType: "snack",
        foodIds: [dense.id],
        caloriesEstimate: dense.calories,
      });
    }
  }

  if (nutrition.proteinRemaining > 30) {
    const protein = foods.find((f) => f.category === "protein" || f.protein > 20);
    if (protein) {
      suggestions.push({
        id: "protein-boost",
        label: `Log ${protein.name}`,
        detail: `${Math.round(nutrition.proteinRemaining)}g protein still needed.`,
        mealType: "lunch",
        foodIds: [protein.id],
        caloriesEstimate: protein.calories,
      });
    }
  }

  return {
    summary: userQuestion
      ? `Based on your question: you have ${Math.round(remaining)} kcal and ${Math.round(nutrition.proteinRemaining)}g protein left today toward your 60kg goal.`
      : `You've logged ${Math.round(nutrition.totals.calories)} / ${nutrition.calorieTarget} kcal today. ${remaining > 0 ? `${Math.round(remaining)} kcal still to hit your bulking target.` : "Calorie target hit — focus on protein and recovery."}`,
    suggestions,
    tip: "Log every meal in Fitness — consistency beats perfection for reaching 60kg.",
  };
}
