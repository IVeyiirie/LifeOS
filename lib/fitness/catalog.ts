import type { FoodCategory, FoodServing } from "./schemas";

export type CatalogServing = Omit<FoodServing, "id"> & { id?: string };

export type CatalogFood = {
  name: string;
  category: FoodCategory;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servingUnit: string;
  servings?: CatalogServing[];
};

function scaleMacros(
  base: Pick<CatalogFood, "calories" | "protein" | "carbs" | "fat">,
  factor: number,
): Pick<CatalogFood, "calories" | "protein" | "carbs" | "fat"> {
  return {
    calories: Math.round(base.calories * factor),
    protein: Math.round(base.protein * factor),
    carbs: Math.round(base.carbs * factor),
    fat: Math.round(base.fat * factor * 10) / 10,
  };
}

/** Built-in food catalog — imported into user DB on first load / import. */
export const FOOD_CATALOG: CatalogFood[] = [
  // Protein
  {
    name: "Chicken breast (100g)",
    category: "protein",
    calories: 165,
    protein: 31,
    carbs: 0,
    fat: 3.6,
    servingUnit: "100g",
    servings: [
      { label: "100g", amount: 100, unit: "g", calories: 165, protein: 31, carbs: 0, fat: 3.6, isDefault: true },
      { label: "150g", amount: 150, unit: "g", ...scaleMacros({ calories: 165, protein: 31, carbs: 0, fat: 3.6 }, 1.5) },
      { label: "200g", amount: 200, unit: "g", ...scaleMacros({ calories: 165, protein: 31, carbs: 0, fat: 3.6 }, 2) },
    ],
  },
  { name: "Salmon fillet (120g)", category: "protein", calories: 230, protein: 25, carbs: 0, fat: 14, servingUnit: "120g" },
  { name: "Tuna canned (100g)", category: "protein", calories: 116, protein: 26, carbs: 0, fat: 1, servingUnit: "100g" },
  { name: "Lean beef mince (100g)", category: "protein", calories: 250, protein: 26, carbs: 0, fat: 15, servingUnit: "100g" },
  { name: "Turkey breast (100g)", category: "protein", calories: 135, protein: 30, carbs: 0, fat: 1, servingUnit: "100g" },
  {
    name: "Eggs (2 large)",
    category: "protein",
    calories: 140,
    protein: 12,
    carbs: 1,
    fat: 10,
    servingUnit: "2 eggs",
    servings: [
      { label: "1 egg", amount: 1, unit: "egg", calories: 70, protein: 6, carbs: 0.5, fat: 5 },
      { label: "2 eggs", amount: 2, unit: "eggs", calories: 140, protein: 12, carbs: 1, fat: 10, isDefault: true },
      { label: "3 eggs", amount: 3, unit: "eggs", calories: 210, protein: 18, carbs: 1.5, fat: 15 },
    ],
  },
  { name: "Egg whites (100g)", category: "protein", calories: 52, protein: 11, carbs: 1, fat: 0, servingUnit: "100g" },
  {
    name: "Whey protein shake",
    category: "protein",
    calories: 120,
    protein: 24,
    carbs: 3,
    fat: 1,
    servingUnit: "scoop",
    servings: [
      { label: "½ scoop", amount: 0.5, unit: "scoop", calories: 60, protein: 12, carbs: 1.5, fat: 0.5 },
      { label: "1 scoop", amount: 1, unit: "scoop", calories: 120, protein: 24, carbs: 3, fat: 1, isDefault: true },
      { label: "2 scoops", amount: 2, unit: "scoop", calories: 240, protein: 48, carbs: 6, fat: 2 },
    ],
  },
  { name: "Greek yogurt (200g)", category: "dairy", calories: 130, protein: 20, carbs: 8, fat: 0, servingUnit: "pot" },
  { name: "Cottage cheese (150g)", category: "dairy", calories: 120, protein: 18, carbs: 4, fat: 3, servingUnit: "150g" },
  { name: "Whole milk (250ml)", category: "dairy", calories: 150, protein: 8, carbs: 12, fat: 8, servingUnit: "glass" },
  { name: "Skim milk (250ml)", category: "dairy", calories: 90, protein: 9, carbs: 12, fat: 0, servingUnit: "glass" },
  { name: "Cheddar cheese (30g)", category: "dairy", calories: 120, protein: 7, carbs: 0, fat: 10, servingUnit: "30g" },
  // Carbs
  {
    name: "Oats (dry 80g)",
    category: "carbs",
    calories: 300,
    protein: 10,
    carbs: 54,
    fat: 5,
    servingUnit: "bowl",
    servings: [
      { label: "40g", amount: 40, unit: "g", calories: 150, protein: 5, carbs: 27, fat: 2.5 },
      { label: "80g", amount: 80, unit: "g", calories: 300, protein: 10, carbs: 54, fat: 5, isDefault: true },
      { label: "120g", amount: 120, unit: "g", calories: 450, protein: 15, carbs: 81, fat: 7.5 },
    ],
  },
  {
    name: "Rice white (cooked 200g)",
    category: "carbs",
    calories: 260,
    protein: 5,
    carbs: 56,
    fat: 0.5,
    servingUnit: "200g",
    servings: [
      { label: "100g", amount: 100, unit: "g", calories: 130, protein: 2.5, carbs: 28, fat: 0.3 },
      { label: "200g", amount: 200, unit: "g", calories: 260, protein: 5, carbs: 56, fat: 0.5, isDefault: true },
      { label: "300g", amount: 300, unit: "g", calories: 390, protein: 7.5, carbs: 84, fat: 0.8 },
    ],
  },
  { name: "Rice brown (cooked 200g)", category: "carbs", calories: 220, protein: 5, carbs: 46, fat: 2, servingUnit: "200g" },
  { name: "Pasta cooked (200g)", category: "carbs", calories: 280, protein: 10, carbs: 56, fat: 1, servingUnit: "200g" },
  { name: "Sweet potato (200g)", category: "carbs", calories: 180, protein: 3, carbs: 41, fat: 0, servingUnit: "200g" },
  { name: "White bread (2 slices)", category: "carbs", calories: 160, protein: 6, carbs: 30, fat: 2, servingUnit: "2 slices" },
  { name: "Bagel plain", category: "carbs", calories: 280, protein: 11, carbs: 55, fat: 1.5, servingUnit: "1 bagel" },
  // Fats
  { name: "Peanut butter (2 tbsp)", category: "fats", calories: 190, protein: 8, carbs: 6, fat: 16, servingUnit: "2 tbsp" },
  { name: "Almonds (30g)", category: "fats", calories: 170, protein: 6, carbs: 6, fat: 15, servingUnit: "30g" },
  { name: "Olive oil (1 tbsp)", category: "fats", calories: 120, protein: 0, carbs: 0, fat: 14, servingUnit: "1 tbsp" },
  { name: "Avocado (half)", category: "fats", calories: 160, protein: 2, carbs: 9, fat: 15, servingUnit: "half" },
  // Fruits
  { name: "Banana (medium)", category: "fruits", calories: 105, protein: 1, carbs: 27, fat: 0.3, servingUnit: "1 banana" },
  { name: "Apple (medium)", category: "fruits", calories: 95, protein: 0.5, carbs: 25, fat: 0.3, servingUnit: "1 apple" },
  { name: "Blueberries (100g)", category: "fruits", calories: 57, protein: 0.7, carbs: 14, fat: 0.3, servingUnit: "100g" },
  { name: "Dates (3 pieces)", category: "fruits", calories: 200, protein: 1, carbs: 54, fat: 0, servingUnit: "3 dates" },
  // Vegetables
  { name: "Broccoli (150g)", category: "vegetables", calories: 50, protein: 4, carbs: 10, fat: 0.5, servingUnit: "150g" },
  { name: "Spinach (100g)", category: "vegetables", calories: 23, protein: 3, carbs: 4, fat: 0, servingUnit: "100g" },
  { name: "Mixed salad (200g)", category: "vegetables", calories: 40, protein: 2, carbs: 8, fat: 0, servingUnit: "bowl" },
  // Snacks & drinks
  {
    name: "Mass gainer shake",
    category: "drinks",
    calories: 400,
    protein: 30,
    carbs: 50,
    fat: 8,
    servingUnit: "serving",
    servings: [
      { label: "½ serving", amount: 0.5, unit: "serving", calories: 200, protein: 15, carbs: 25, fat: 4 },
      { label: "1 serving", amount: 1, unit: "serving", calories: 400, protein: 30, carbs: 50, fat: 8, isDefault: true },
    ],
  },
  { name: "Chocolate milk (300ml)", category: "drinks", calories: 210, protein: 8, carbs: 26, fat: 8, servingUnit: "300ml" },
  { name: "Granola bar", category: "snacks", calories: 190, protein: 4, carbs: 29, fat: 7, servingUnit: "1 bar" },
  { name: "Trail mix (40g)", category: "snacks", calories: 200, protein: 5, carbs: 18, fat: 12, servingUnit: "40g" },
  // Composite meals
  { name: "Chicken rice bowl", category: "meals", calories: 550, protein: 40, carbs: 60, fat: 12, servingUnit: "bowl" },
  { name: "Overnight oats jar", category: "meals", calories: 420, protein: 18, carbs: 55, fat: 14, servingUnit: "jar" },
  { name: "Post-workout shake meal", category: "meals", calories: 380, protein: 35, carbs: 45, fat: 6, servingUnit: "serving" },
];

export const FOOD_CATEGORIES: { id: FoodCategory; label: string }[] = [
  { id: "protein", label: "Protein" },
  { id: "dairy", label: "Dairy" },
  { id: "carbs", label: "Carbs" },
  { id: "fats", label: "Fats" },
  { id: "fruits", label: "Fruits" },
  { id: "vegetables", label: "Vegetables" },
  { id: "snacks", label: "Snacks" },
  { id: "drinks", label: "Drinks" },
  { id: "meals", label: "Meals" },
  { id: "other", label: "Other" },
];

export const DEFAULT_MEAL_PRESETS = [
  {
    name: "Bulking breakfast",
    mealType: "breakfast" as const,
    description: "Oats, eggs, milk, banana — ~700 kcal",
    itemNames: ["Oats (dry 80g)", "Eggs (2 large)", "Whole milk (250ml)", "Banana (medium)"],
  },
  {
    name: "High-protein lunch",
    mealType: "lunch" as const,
    description: "Chicken, rice, yogurt",
    itemNames: ["Chicken breast (100g)", "Rice white (cooked 200g)", "Greek yogurt (200g)"],
  },
  {
    name: "Post-workout stack",
    mealType: "snack" as const,
    description: "Shake + banana after training",
    itemNames: ["Whey protein shake", "Banana (medium)", "Chocolate milk (300ml)"],
  },
  {
    name: "Calorie bomb snack",
    mealType: "snack" as const,
    description: "PB + milk for surplus",
    itemNames: ["Peanut butter (2 tbsp)", "Whole milk (250ml)", "Granola bar"],
  },
  {
    name: "Evening mass meal",
    mealType: "dinner" as const,
    description: "Beef, potato, veg",
    itemNames: ["Lean beef mince (100g)", "Sweet potato (200g)", "Broccoli (150g)"],
  },
];
