"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import {
  Apple,
  Bot,
  Calculator,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Target,
  Trash2,
  Utensils,
  UtensilsCrossed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { MealLogger } from "@/components/fitness/meal-logger";
import { FitnessCoach } from "@/components/fitness/fitness-coach";
import { CalorieCalculatorPanel } from "@/components/fitness/calorie-calculator-panel";
import { FOOD_CATEGORIES } from "@/lib/fitness/catalog";
import { getDefaultServing, getFoodServings } from "@/lib/fitness/servings";
import type {
  CalculatorResult,
  Exercise,
  FitnessSettings,
  FoodItem,
  FoodServing,
  MealEntry,
  MealPreset,
  MealType,
  WeightLog,
  WorkoutLog,
} from "@/lib/fitness/schemas";

type FitnessOverview = {
  date: string;
  settings: FitnessSettings;
  nutrition: {
    totals: { calories: number; protein: number; carbs: number; fat: number };
    calorieTarget: number;
    proteinTargetG: number;
    calorieRemaining: number;
    proteinRemaining: number;
  };
  week: { date: string; calories: number; protein: number; target: number }[];
  meals: MealEntry[];
  mealsByType: Record<MealType, MealEntry[]>;
  workouts: WorkoutLog[];
  weightLogs: WeightLog[];
  latestWeight: WeightLog | null;
  weightProgress: { current: number | null; remaining: number | null };
  foods: FoodItem[];
  exercises: Exercise[];
  presets: MealPreset[];
  recentFoodIds: string[];
};

type Tab = "meals" | "coach" | "calculator" | "today" | "foods" | "train";

export default function FitnessApp({ initialData }: { initialData: FitnessOverview }) {
  const [tab, setTab] = useState<Tab>("meals");
  const [data, setData] = useState(initialData);
  const [pending, setPending] = useState(false);
  const today = initialData.date;

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/fitness?date=${today}`);
      if (!res.ok) throw new Error("Failed");
      setData(await res.json());
    } catch (e) {
      console.error(e);
    }
  }, [today]);

  async function apiPost(type: string, payload?: Record<string, unknown> | Record<string, unknown>[]) {
    setPending(true);
    try {
      const res = await fetch("/api/fitness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, data: payload ?? {} }),
      });
      if (!res.ok) throw new Error("Failed");
      const json = await res.json();
      await load();
      return json;
    } finally {
      setPending(false);
    }
  }

  async function apiDelete(type: string, id: string) {
    setPending(true);
    try {
      await fetch("/api/fitness", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id }),
      });
      await load();
    } finally {
      setPending(false);
    }
  }

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "meals", label: "Meals", icon: UtensilsCrossed },
    { id: "coach", label: "Coach", icon: Bot },
    { id: "calculator", label: "Calculator", icon: Calculator },
    { id: "today", label: "Overview", icon: Utensils },
    { id: "foods", label: "Food DB", icon: Apple },
    { id: "train", label: "Train", icon: Dumbbell },
  ];

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Dumbbell className="w-6 h-6 text-chart-2" />
            <h1 className="text-2xl font-bold tracking-tight">Fitness</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Full nutrition & training hub ·{" "}
            <Link href="/dashboard/goals/achieve-60kg" className="text-primary hover:underline">
              60kg goal
            </Link>
          </p>
        </div>
        <nav className="flex gap-1 p-1 rounded-lg bg-muted/50 border border-border/40 overflow-x-auto">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                tab === id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      {tab === "meals" && (
        <MealLogger
          date={today}
          foods={data.foods}
          mealsByType={data.mealsByType}
          presets={data.presets}
          recentFoodIds={data.recentFoodIds}
          nutrition={data.nutrition}
          pending={pending}
          onBatchLog={(entries) => apiPost("meals_batch", entries)}
          onLogPreset={(id) => apiPost("log_preset", { presetId: id, date: today })}
          onRemove={(id) => apiDelete("meal", id)}
          onToggleFavorite={(id, favorite) => apiPost("food_favorite", { id, favorite })}
          onQuickAdd={(p) => apiPost("meal", p)}
        />
      )}

      {tab === "coach" && (
        <FitnessCoach
          date={today}
          foods={data.foods}
          pending={pending}
          onApplySuggestion={async (foodIds, mealType) => {
            const entries = foodIds
              .map((id) => data.foods.find((f) => f.id === id))
              .filter(Boolean)
              .map((food) => {
                const serving = getDefaultServing(food!);
                return {
                  date: today,
                  mealType,
                  foodId: food!.id,
                  name: food!.name,
                  quantity: 1,
                  servingId: serving.id,
                  servingLabel: serving.label,
                  calories: serving.calories,
                  protein: serving.protein,
                  carbs: serving.carbs,
                  fat: serving.fat,
                };
              });
            if (entries.length) await apiPost("meals_batch", entries);
          }}
        />
      )}

      {tab === "calculator" && (
        <CalorieCalculatorPanel
          settings={data.settings}
          pending={pending}
          onCalculate={async (input) => {
            const json = await apiPost("calculate_calories", input);
            return json as { result: CalculatorResult; settings?: FitnessSettings } | null;
          }}
        />
      )}

      {tab === "today" && (
        <OverviewTab data={data} today={today} pending={pending} onPost={apiPost} />
      )}

      {tab === "foods" && (
        <FoodsTab foods={data.foods} pending={pending} onPost={apiPost} onRemove={apiDelete} onImport={load} />
      )}

      {tab === "train" && (
        <TrainTab
          exercises={data.exercises}
          workouts={data.workouts}
          today={today}
          pending={pending}
          onPost={apiPost}
          onRemove={apiDelete}
        />
      )}
    </div>
  );
}

function OverviewTab({
  data,
  today,
  pending,
  onPost,
}: {
  data: FitnessOverview;
  today: string;
  pending: boolean;
  onPost: (type: string, p?: Record<string, unknown>) => Promise<void>;
}) {
  const [weight, setWeight] = useState("");
  const maxCal = Math.max(...data.week.map((d) => d.calories), data.nutrition.calorieTarget);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MiniStat icon={Flame} label="Calories" value={`${Math.round(data.nutrition.totals.calories)} / ${data.nutrition.calorieTarget}`} />
        <MiniStat icon={Target} label="Protein" value={`${Math.round(data.nutrition.totals.protein)}g / ${data.nutrition.proteinTargetG}g`} />
        <MiniStat
          icon={Scale}
          label="Weight"
          value={data.latestWeight ? `${data.latestWeight.weightKg} kg` : "—"}
          sub={data.weightProgress.remaining != null ? `${data.weightProgress.remaining.toFixed(1)} kg to go` : undefined}
        />
        <MiniStat icon={Dumbbell} label="Workouts" value={String(data.workouts.length)} sub="today" />
      </div>

      <div className="p-4 rounded-xl border border-border/50 bg-card/30">
        <p className="text-sm font-semibold mb-3">7-day calories</p>
        <div className="flex items-end gap-1.5 h-24">
          {data.week.map((d) => (
            <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
              <div
                className="w-full rounded-t bg-primary/80 min-h-[4px] transition-all"
                style={{ height: `${Math.max(4, (d.calories / maxCal) * 80)}px` }}
                title={`${d.calories} kcal`}
              />
              <span className="text-[9px] text-muted-foreground">{d.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const kg = parseFloat(weight);
          if (!kg) return;
          await onPost("weight", { date: today, weightKg: kg });
          setWeight("");
        }}
        className="flex gap-2 p-4 rounded-xl border border-border/50"
      >
        <Scale className="w-5 h-5 text-muted-foreground mt-2" />
        <input
          type="number"
          step="0.1"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          placeholder="Log weight (kg)"
          className="flex-1 text-sm rounded-lg border border-border/50 px-3 py-2"
        />
        <Button type="submit" size="sm" disabled={pending || !weight}>
          Log
        </Button>
      </form>

      <div className="space-y-1">
        <p className="text-sm font-medium text-muted-foreground">Weight history</p>
        {data.weightLogs.slice(0, 10).map((w) => (
          <div key={w.id} className="flex justify-between text-sm py-1.5 border-b border-border/20">
            <span className="text-muted-foreground">{w.date}</span>
            <span className="font-medium">{w.weightKg} kg</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="p-3 rounded-xl border border-border/50 bg-card/40">
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-0.5">
        <Icon className="w-3 h-3" />
        {label}
      </div>
      <p className="text-base font-bold">{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
    </div>
  );
}

function FoodsTab({
  foods,
  pending,
  onPost,
  onRemove,
  onImport,
}: {
  foods: FoodItem[];
  pending: boolean;
  onPost: (type: string, p?: Record<string, unknown>) => Promise<unknown>;
  onRemove: (type: string, id: string) => Promise<void>;
  onImport: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [category, setCategory] = useState("protein");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [servingForms, setServingForms] = useState<Record<string, Partial<FoodServing>>>({});

  function getServingForm(foodId: string): Partial<FoodServing> {
    return servingForms[foodId] ?? { label: "", calories: 0, protein: 0, carbs: 0, fat: 0, amount: 1, unit: "serving" };
  }

  function updateServingForm(foodId: string, patch: Partial<FoodServing>) {
    setServingForms((prev) => ({ ...prev, [foodId]: { ...getServingForm(foodId), ...patch } }));
  }

  async function addServing(food: FoodItem) {
    const form = getServingForm(food.id);
    if (!form.label?.trim() || !form.calories) return;
    const newServing: FoodServing = {
      id: crypto.randomUUID(),
      label: form.label.trim(),
      amount: form.amount ?? 1,
      unit: form.unit ?? "serving",
      calories: form.calories ?? 0,
      protein: form.protein ?? 0,
      carbs: form.carbs ?? 0,
      fat: form.fat ?? 0,
    };
    const servings = [...getFoodServings(food), newServing];
    await onPost("food_update", { id: food.id, servings });
    setServingForms((prev) => {
      const next = { ...prev };
      delete next[food.id];
      return next;
    });
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="space-y-3">
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={async () => {
            await onPost("import_catalog");
            await onImport();
          }}
        >
          Import full food catalog ({foods.length} now)
        </Button>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim() || !calories) return;
            await onPost("food", {
              name: name.trim(),
              category,
              calories: parseFloat(calories),
              protein: parseFloat(protein) || 0,
              carbs: 0,
              fat: 0,
              servingSize: 1,
              servingUnit: "serving",
              servings: [],
              favorite: false,
            });
            setName("");
            setCalories("");
            setProtein("");
          }}
          className="space-y-3 p-4 rounded-xl border border-border/50"
        >
          <h2 className="font-semibold flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add custom food
          </h2>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="w-full text-sm rounded-lg border px-3 py-2" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full text-sm rounded-lg border px-3 py-2">
            {FOOD_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <input type="number" value={calories} onChange={(e) => setCalories(e.target.value)} placeholder="Calories" className="flex-1 text-sm rounded-lg border px-3 py-2" />
            <input type="number" value={protein} onChange={(e) => setProtein(e.target.value)} placeholder="Protein" className="flex-1 text-sm rounded-lg border px-3 py-2" />
          </div>
          <Button type="submit" size="sm" disabled={pending}>Save</Button>
        </form>
      </div>
      <div className="space-y-1 max-h-[560px] overflow-y-auto">
        <h2 className="font-semibold sticky top-0 bg-background/80 py-1 z-10">{foods.length} foods</h2>
        {foods.map((f) => {
          const servings = getFoodServings(f);
          const expanded = expandedId === f.id;
          const form = getServingForm(f.id);
          return (
            <div key={f.id} className="rounded-lg border border-border/30 text-sm overflow-hidden">
              <div className="flex justify-between p-2">
                <button
                  type="button"
                  className="flex-1 text-left"
                  onClick={() => setExpandedId(expanded ? null : f.id)}
                >
                  <p className="font-medium">{f.name}</p>
                  <p className="text-[10px] text-muted-foreground capitalize">
                    {f.category} · {f.calories} kcal · {f.protein}g P
                    {servings.length > 1 && ` · ${servings.length} servings`}
                  </p>
                </button>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => setExpandedId(expanded ? null : f.id)} className="p-1 text-muted-foreground">
                    {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  <button type="button" onClick={() => onRemove("food", f.id)} className="p-1 text-muted-foreground hover:text-destructive">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {expanded && (
                <div className="px-2 pb-2 space-y-2 border-t border-border/20 pt-2">
                  {servings.map((s) => (
                    <div key={s.id} className="flex justify-between text-xs px-1">
                      <span>
                        {s.label}
                        {s.isDefault && <span className="text-primary ml-1">(default)</span>}
                      </span>
                      <span className="text-muted-foreground">{s.calories} kcal · {s.protein}g P</span>
                    </div>
                  ))}
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <input
                      value={form.label ?? ""}
                      onChange={(e) => updateServingForm(f.id, { label: e.target.value })}
                      placeholder="Serving label"
                      className="col-span-2 text-xs rounded border px-2 py-1"
                    />
                    <input
                      type="number"
                      value={form.calories ?? ""}
                      onChange={(e) => updateServingForm(f.id, { calories: parseFloat(e.target.value) || 0 })}
                      placeholder="Cal"
                      className="text-xs rounded border px-2 py-1"
                    />
                    <input
                      type="number"
                      value={form.protein ?? ""}
                      onChange={(e) => updateServingForm(f.id, { protein: parseFloat(e.target.value) || 0 })}
                      placeholder="Protein"
                      className="text-xs rounded border px-2 py-1"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="col-span-2 h-7 text-xs"
                      disabled={pending || !form.label?.trim() || !form.calories}
                      onClick={() => addServing(f)}
                    >
                      Add serving
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TrainTab({
  exercises,
  workouts,
  today,
  pending,
  onPost,
  onRemove,
}: {
  exercises: Exercise[];
  workouts: WorkoutLog[];
  today: string;
  pending: boolean;
  onPost: (type: string, p?: Record<string, unknown>) => Promise<void>;
  onRemove: (type: string, id: string) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [exerciseId, setExerciseId] = useState("");

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="space-y-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return;
            await onPost("exercise", { name: name.trim(), muscleGroup: "", type: "strength", defaultSets: 3, defaultReps: 10 });
            setName("");
          }}
          className="p-4 rounded-xl border space-y-2"
        >
          <h2 className="font-semibold text-sm">New exercise</h2>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Exercise name" className="w-full text-sm rounded-lg border px-3 py-2" />
          <Button type="submit" size="sm" disabled={pending}>Add</Button>
        </form>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ex = exercises.find((x) => x.id === exerciseId);
            if (!ex) return;
            await onPost("workout", { date: today, exerciseId: ex.id, exerciseName: ex.name, sets: ex.defaultSets, reps: ex.defaultReps });
          }}
          className="p-4 rounded-xl border space-y-2"
        >
          <h2 className="font-semibold text-sm">Log workout</h2>
          <select value={exerciseId} onChange={(e) => setExerciseId(e.target.value)} className="w-full text-sm rounded-lg border px-3 py-2" required>
            <option value="">Select…</option>
            {exercises.map((ex) => (
              <option key={ex.id} value={ex.id}>{ex.name}</option>
            ))}
          </select>
          <Button type="submit" size="sm" disabled={pending || !exerciseId}>Log today</Button>
        </form>
      </div>
      <div>
        <h2 className="font-semibold text-sm mb-2">Today&apos;s sessions</h2>
        {workouts.map((w) => (
          <div key={w.id} className="flex justify-between p-2 border-b text-sm">
            <span>{w.exerciseName} {w.sets != null && `${w.sets}×${w.reps}`}</span>
            <button type="button" onClick={() => onRemove("workout", w.id)}><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
