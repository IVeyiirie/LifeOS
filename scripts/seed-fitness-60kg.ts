/**
 * Seed fitness staples, 60kg goal tasks, and link habits.
 * Run: npx tsx scripts/seed-fitness-60kg.ts
 */
import { createFood, createExercise, listFoods, listExercises } from "../lib/fitness/fs";
import { createTask } from "../lib/tasks/fs";
import { readGoal, writeGoal } from "../lib/goals/fs";

const FOODS = [
  { name: "Chicken breast (100g)", calories: 165, protein: 31, carbs: 0, fat: 3.6, servingUnit: "100g" },
  { name: "Greek yogurt (200g)", calories: 130, protein: 20, carbs: 8, fat: 0, servingUnit: "pot" },
  { name: "Oats (dry 80g)", calories: 300, protein: 10, carbs: 54, fat: 5, servingUnit: "bowl" },
  { name: "Peanut butter (2 tbsp)", calories: 190, protein: 8, carbs: 6, fat: 16, servingUnit: "serving" },
  { name: "Whole milk (250ml)", calories: 150, protein: 8, carbs: 12, fat: 8, servingUnit: "glass" },
  { name: "Eggs (2 large)", calories: 140, protein: 12, carbs: 1, fat: 10, servingUnit: "2 eggs" },
  { name: "Rice (cooked 200g)", calories: 260, protein: 5, carbs: 56, fat: 0.5, servingUnit: "200g" },
  { name: "Banana (medium)", calories: 105, protein: 1, carbs: 27, fat: 0.3, servingUnit: "1 banana" },
  { name: "Protein shake", calories: 120, protein: 24, carbs: 3, fat: 1, servingUnit: "scoop" },
  { name: "Mass gainer shake", calories: 400, protein: 30, carbs: 50, fat: 8, servingUnit: "serving" },
];

const EXERCISES = [
  { name: "Bench press", muscleGroup: "chest", type: "strength" as const, defaultSets: 4, defaultReps: 8 },
  { name: "Squat", muscleGroup: "legs", type: "strength" as const, defaultSets: 4, defaultReps: 6 },
  { name: "Deadlift", muscleGroup: "back", type: "strength" as const, defaultSets: 3, defaultReps: 5 },
  { name: "Overhead press", muscleGroup: "shoulders", type: "strength" as const, defaultSets: 3, defaultReps: 8 },
  { name: "Pull-ups", muscleGroup: "back", type: "strength" as const, defaultSets: 3, defaultReps: 8 },
  { name: "Morning walk/jog", muscleGroup: "cardio", type: "cardio" as const, defaultDurationMin: 30 },
  { name: "Push-ups", muscleGroup: "chest", type: "strength" as const, defaultSets: 3, defaultReps: 20 },
];

const TASKS = [
  {
    title: "Calculate daily calorie surplus target (TDEE + 300–500)",
    description: "Use Fitness page calorie target; adjust weekly based on weigh-in trend toward 60kg.",
    priority: "high" as const,
    dueDate: "2026-06-13",
  },
  {
    title: "Weekly meal prep session (Sun)",
    description: "Prep chicken, rice, oats, and shakes for the week — log staples in Fitness food database.",
    priority: "high" as const,
    dueDate: "2026-06-08",
  },
  {
    title: "Baseline: log starting weight + note in Fitness",
    description: "First entry on Fitness → Today tab. Target: 60kg by 2026-08-30.",
    priority: "high" as const,
    dueDate: "2026-06-07",
  },
  {
    title: "Block 3× strength sessions on calendar",
    description: "Mon/Wed/Fri or similar — use exercises from Fitness library.",
    priority: "medium" as const,
    dueDate: "2026-06-10",
  },
  {
    title: "Sunday weigh-in review ritual",
    description: "Check Fitness weight trend + habit streaks; tweak calories if gaining <0.25kg/week.",
    priority: "medium" as const,
    dueDate: "2026-06-08",
  },
  {
    title: "Buy bulking staples (oats, peanut butter, milk, chicken)",
    description: "Stock kitchen for 2800+ kcal/day — items already in Fitness food DB.",
    priority: "medium" as const,
    dueDate: "2026-06-09",
  },
];

const LINKED_HABITS = [
  "track-daily-calories",
  "strength-training",
  "protein-every-meal",
  "weekly-weigh-in",
  "morning-walk-jog",
  "eat-4-meals",
  "drink-2l-water",
  "sleep-7-hours",
];

async function main() {
  const existingFoods = await listFoods();
  const existingNames = new Set(existingFoods.map((f) => f.name));

  for (const food of FOODS) {
    if (existingNames.has(food.name)) continue;
    await createFood({
      ...food,
      brand: "",
      servingSize: 1,
    });
    console.log("Food:", food.name);
  }

  const existingEx = await listExercises();
  const exNames = new Set(existingEx.map((e) => e.name));
  for (const ex of EXERCISES) {
    if (exNames.has(ex.name)) continue;
    await createExercise({
      name: ex.name,
      muscleGroup: ex.muscleGroup,
      type: ex.type,
      defaultSets: ex.defaultSets,
      defaultReps: ex.defaultReps,
      defaultDurationMin: ex.defaultDurationMin,
      notes: "",
    });
    console.log("Exercise:", ex.name);
  }

  for (const t of TASKS) {
    const task = await createTask({ ...t, goalSlug: "achieve-60kg" });
    console.log("Task:", task.title);
  }

  const goal = await readGoal("achieve-60kg");
  if (goal) {
    await writeGoal({
      ...goal,
      linkedHabits: LINKED_HABITS,
      milestones: goal.milestones.length
        ? goal.milestones
        : [
            { id: "m1", title: "Reach 57kg", completed: false, dueDate: "2026-07-15" },
            { id: "m2", title: "Reach 59kg", completed: false, dueDate: "2026-08-15" },
            { id: "m3", title: "Hit 60kg", completed: false, dueDate: "2026-08-30" },
          ],
    });
    console.log("Goal linked habits + milestones updated");
  }

  console.log("Done.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
