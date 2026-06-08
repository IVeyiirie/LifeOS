import { randomUUID } from "node:crypto";
import type { FoodItem, FoodServing } from "./schemas";

export function deriveLegacyServing(food: FoodItem): FoodServing {
  const label =
    food.servingUnit === "serving"
      ? `${food.servingSize} serving${food.servingSize !== 1 ? "s" : ""}`
      : food.servingSize === 1
        ? food.servingUnit
        : `${food.servingSize} ${food.servingUnit}`;
  return {
    id: "default",
    label,
    amount: food.servingSize,
    unit: food.servingUnit,
    calories: food.calories,
    protein: food.protein,
    carbs: food.carbs,
    fat: food.fat,
    isDefault: true,
  };
}

function pickDefaultServing(servings: FoodServing[]): FoodServing {
  return servings.find((s) => s.isDefault) ?? servings[0]!;
}

function applyDefaultServing(food: FoodItem, servings: FoodServing[]): FoodItem {
  const defaultServing = pickDefaultServing(servings);
  return {
    ...food,
    servings,
    calories: defaultServing.calories,
    protein: defaultServing.protein,
    carbs: defaultServing.carbs,
    fat: defaultServing.fat,
    servingSize: defaultServing.amount,
    servingUnit: defaultServing.unit,
  };
}

export function normalizeFood(food: FoodItem): FoodItem {
  if (food.servings && food.servings.length > 0) {
    return applyDefaultServing(food, food.servings);
  }
  const legacy = deriveLegacyServing(food);
  return applyDefaultServing(food, [legacy]);
}

export function getFoodServings(food: FoodItem): FoodServing[] {
  if (food.servings && food.servings.length > 0) {
    return food.servings;
  }
  return [deriveLegacyServing(food)];
}

export function getDefaultServing(food: FoodItem): FoodServing {
  return pickDefaultServing(getFoodServings(food));
}

export function getServingById(food: FoodItem, servingId?: string): FoodServing {
  const servings = getFoodServings(food);
  if (servingId) {
    const found = servings.find((s) => s.id === servingId);
    if (found) return found;
  }
  return pickDefaultServing(servings);
}

export function computeServingMacros(
  serving: FoodServing,
  quantity: number,
): { calories: number; protein: number; carbs: number; fat: number } {
  return {
    calories: Math.round(serving.calories * quantity),
    protein: Math.round(serving.protein * quantity),
    carbs: Math.round(serving.carbs * quantity),
    fat: Math.round(serving.fat * quantity),
  };
}

export function syncFoodDefaultFromServing(food: FoodItem): FoodItem {
  if (!food.servings || food.servings.length === 0) {
    return normalizeFood(food);
  }
  return applyDefaultServing(food, food.servings);
}

export function createServingFromMacros(
  label: string,
  macros: Pick<FoodServing, "calories" | "protein" | "carbs" | "fat" | "amount" | "unit">,
  isDefault = false,
): FoodServing {
  return {
    id: randomUUID(),
    label,
    amount: macros.amount ?? 1,
    unit: macros.unit ?? "serving",
    calories: macros.calories,
    protein: macros.protein,
    carbs: macros.carbs,
    fat: macros.fat,
    isDefault,
  };
}
