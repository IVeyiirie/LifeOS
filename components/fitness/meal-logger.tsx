"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Search,
  Star,
  Trash2,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FOOD_CATEGORIES } from "@/lib/fitness/catalog";
import {
  computeServingMacros,
  getDefaultServing,
  getFoodServings,
  getServingById,
} from "@/lib/fitness/servings";
import type {
  FoodCategory,
  FoodItem,
  MealEntry,
  MealPreset,
  MealType,
} from "@/lib/fitness/schemas";

const MEAL_TYPES: { id: MealType; label: string; emoji: string }[] = [
  { id: "breakfast", label: "Breakfast", emoji: "🌅" },
  { id: "lunch", label: "Lunch", emoji: "☀️" },
  { id: "dinner", label: "Dinner", emoji: "🌙" },
  { id: "snack", label: "Snack", emoji: "🍎" },
];

type Props = {
  date: string;
  foods: FoodItem[];
  mealsByType: Record<MealType, MealEntry[]>;
  presets: MealPreset[];
  recentFoodIds: string[];
  nutrition: {
    totals: { calories: number; protein: number; carbs: number; fat: number };
    calorieTarget: number;
    proteinTargetG: number;
    calorieRemaining: number;
    proteinRemaining: number;
  };
  pending: boolean;
  onBatchLog: (entries: Record<string, unknown>[]) => Promise<void>;
  onLogPreset: (presetId: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  onToggleFavorite: (id: string, favorite: boolean) => Promise<void>;
  onQuickAdd: (payload: Record<string, unknown>) => Promise<void>;
};

export function MealLogger({
  date,
  foods,
  mealsByType,
  presets,
  recentFoodIds,
  nutrition,
  pending,
  onBatchLog,
  onLogPreset,
  onRemove,
  onToggleFavorite,
  onQuickAdd,
}: Props) {
  const [mealType, setMealType] = useState<MealType>("lunch");
  const [category, setCategory] = useState<FoodCategory | "all" | "favorites">("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Record<string, { qty: number; servingId: string }>>({});
  const [expandedMeal, setExpandedMeal] = useState<MealType | null>("lunch");
  const [quickName, setQuickName] = useState("");
  const [quickCal, setQuickCal] = useState("");
  const [quickProtein, setQuickProtein] = useState("");

  const filteredFoods = useMemo(() => {
    let list = foods;
    if (category === "favorites") list = list.filter((f) => f.favorite);
    else if (category !== "all") list = list.filter((f) => (f.category ?? "other") === category);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((f) => f.name.toLowerCase().includes(q));
    }
    return list;
  }, [foods, category, search]);

  const recentFoods = useMemo(
    () => recentFoodIds.map((id) => foods.find((f) => f.id === id)).filter(Boolean) as FoodItem[],
    [recentFoodIds, foods],
  );

  const selectedCount = Object.keys(selected).length;
  const selectedTotals = useMemo(() => {
    let cal = 0;
    let pro = 0;
    for (const [id, sel] of Object.entries(selected)) {
      const f = foods.find((x) => x.id === id);
      if (!f) continue;
      const serving = getServingById(f, sel.servingId);
      const macros = computeServingMacros(serving, sel.qty);
      cal += macros.calories;
      pro += macros.protein;
    }
    return { cal: Math.round(cal), pro: Math.round(pro) };
  }, [selected, foods]);

  function toggleFood(id: string) {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else {
        const food = foods.find((f) => f.id === id);
        const defaultServing = food ? getDefaultServing(food) : null;
        next[id] = { qty: 1, servingId: defaultServing?.id ?? "default" };
      }
      return next;
    });
  }

  function setQty(id: string, qty: number) {
    if (qty <= 0) {
      setSelected((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      return;
    }
    setSelected((prev) => {
      const current = prev[id];
      if (!current) return prev;
      return { ...prev, [id]: { ...current, qty } };
    });
  }

  function setServing(id: string, servingId: string) {
    setSelected((prev) => {
      const current = prev[id];
      if (!current) return prev;
      return { ...prev, [id]: { ...current, servingId } };
    });
  }

  async function logSelected() {
    const entries = Object.entries(selected).map(([foodId, sel]) => {
      const food = foods.find((f) => f.id === foodId)!;
      const serving = getServingById(food, sel.servingId);
      const macros = computeServingMacros(serving, sel.qty);
      return {
        date,
        mealType,
        foodId: food.id,
        name: food.name,
        quantity: sel.qty,
        servingId: serving.id,
        servingLabel: serving.label,
        calories: macros.calories,
        protein: macros.protein,
        carbs: macros.carbs,
        fat: macros.fat,
      };
    });
    if (entries.length === 0) return;
    await onBatchLog(entries);
    setSelected({});
  }

  async function logSingleFood(food: FoodItem, qty = 1, servingId?: string) {
    const serving = getServingById(food, servingId);
    const macros = computeServingMacros(serving, qty);
    await onBatchLog([
      {
        date,
        mealType,
        foodId: food.id,
        name: food.name,
        quantity: qty,
        servingId: serving.id,
        servingLabel: serving.label,
        calories: macros.calories,
        protein: macros.protein,
        carbs: macros.carbs,
        fat: macros.fat,
      },
    ]);
  }

  async function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!quickName.trim() || !quickCal) return;
    await onQuickAdd({
      date,
      mealType,
      name: quickName.trim(),
      quantity: 1,
      calories: parseFloat(quickCal),
      protein: parseFloat(quickProtein) || 0,
      carbs: 0,
      fat: 0,
    });
    setQuickName("");
    setQuickCal("");
    setQuickProtein("");
  }

  return (
    <div className="space-y-5">
      {/* Macro summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[
          { label: "Calories", val: nutrition.totals.calories, max: nutrition.calorieTarget, unit: "kcal" },
          { label: "Protein", val: nutrition.totals.protein, max: nutrition.proteinTargetG, unit: "g" },
          { label: "Carbs", val: nutrition.totals.carbs, max: 350, unit: "g" },
          { label: "Fat", val: nutrition.totals.fat, max: 90, unit: "g" },
        ].map((m) => (
          <div key={m.label} className="p-3 rounded-xl border border-border/50 bg-card/40">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{m.label}</p>
            <p className="text-lg font-bold">
              {Math.round(m.val)}
              <span className="text-xs font-normal text-muted-foreground"> / {m.max}{m.unit === "kcal" ? "" : m.unit}</span>
            </p>
            <div className="mt-1.5 h-1 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary rounded-full"
                style={{ width: `${Math.min(100, (m.val / m.max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Meal type — Cursor-style pills */}
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2">Which meal?</p>
        <div className="flex flex-wrap gap-1.5">
          {MEAL_TYPES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMealType(m.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                mealType === m.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/60 bg-background/80 hover:bg-muted/60"
              }`}
            >
              <span>{m.emoji}</span>
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Presets — one-tap meals */}
      {presets.length > 0 && (
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">Quick meals (one tap)</p>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => {
              const totalCal = p.items.reduce((s, i) => s + i.calories * i.quantity, 0);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={pending}
                  onClick={() => onLogPreset(p.id)}
                  className="text-left px-3 py-2 rounded-xl border border-primary/25 bg-primary/5 hover:bg-primary/10 transition-colors max-w-[200px]"
                >
                  <p className="text-xs font-semibold">{p.name}</p>
                  <p className="text-[10px] text-muted-foreground capitalize">
                    {p.mealType} · ~{totalCal} kcal
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent + favorites quick add */}
      {(recentFoods.length > 0 || foods.some((f) => f.favorite)) && (
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">Quick add</p>
          <div className="flex flex-wrap gap-1.5">
            {[...recentFoods, ...foods.filter((f) => f.favorite && !recentFoodIds.includes(f.id))].slice(0, 12).map((f) => (
              <button
                key={f.id}
                type="button"
                disabled={pending}
                onClick={() => logSingleFood(f)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-border/50 bg-background/80 text-xs hover:bg-muted/60"
              >
                {f.favorite && <Star className="w-3 h-3 fill-warning text-warning" />}
                {f.name.split("(")[0]?.trim()} · {getDefaultServing(f).calories}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Multi-select food picker */}
      <div className="rounded-xl border border-border/50 bg-card/30 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search foods…"
              className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border border-border/50 bg-background"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1">
          <CategoryChip active={category === "all"} onClick={() => setCategory("all")} label="All" />
          <CategoryChip active={category === "favorites"} onClick={() => setCategory("favorites")} label="★ Favorites" />
          {FOOD_CATEGORIES.filter((c) => c.id !== "other").map((c) => (
            <CategoryChip
              key={c.id}
              active={category === c.id}
              onClick={() => setCategory(c.id)}
              label={c.label}
            />
          ))}
        </div>

        <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
          {filteredFoods.length === 0 && (
            <p className="text-sm text-muted-foreground py-4 text-center">No foods match — add some in the Foods tab or import catalog.</p>
          )}
          {filteredFoods.map((food) => {
            const isSelected = food.id in selected;
            const sel = selected[food.id];
            const qty = sel?.qty ?? 1;
            const servings = getFoodServings(food);
            const displayServing = isSelected
              ? getServingById(food, sel?.servingId)
              : getDefaultServing(food);
            return (
              <div
                key={food.id}
                className={`flex items-center gap-2 p-2 rounded-lg border text-sm transition-colors ${
                  isSelected ? "border-primary/40 bg-primary/5" : "border-border/30 hover:bg-muted/30"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleFood(food.id)}
                  className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                    isSelected ? "bg-primary border-primary text-primary-foreground" : "border-border"
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3" />}
                </button>
                <button type="button" className="flex-1 text-left min-w-0" onClick={() => toggleFood(food.id)}>
                  <span className="font-medium truncate block">{food.name}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {displayServing.calories} kcal · {displayServing.protein}g P · {displayServing.carbs}g C
                    {servings.length > 1 && ` · ${servings.length} servings`}
                  </span>
                </button>
                {isSelected && servings.length > 1 && (
                  <select
                    value={sel?.servingId ?? getDefaultServing(food).id}
                    onChange={(e) => setServing(food.id, e.target.value)}
                    className="text-[10px] rounded border border-border/50 px-1 py-1 max-w-[90px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {servings.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                )}
                {isSelected && (
                  <input
                    type="number"
                    min="0.25"
                    step="0.25"
                    value={qty}
                    onChange={(e) => setQty(food.id, parseFloat(e.target.value) || 1)}
                    className="w-14 text-xs rounded border border-border/50 px-1.5 py-1 text-center"
                    onClick={(e) => e.stopPropagation()}
                  />
                )}
                <button
                  type="button"
                  onClick={() => onToggleFavorite(food.id, !food.favorite)}
                  className="p-1 text-muted-foreground hover:text-warning"
                >
                  <Star className={`w-3.5 h-3.5 ${food.favorite ? "fill-warning text-warning" : ""}`} />
                </button>
              </div>
            );
          })}
        </div>

        {selectedCount > 0 && (
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-border/40">
            <p className="text-xs text-muted-foreground">
              {selectedCount} selected · ~{selectedTotals.cal} kcal · {selectedTotals.pro}g protein
            </p>
            <Button size="sm" disabled={pending} onClick={logSelected} className="gap-1.5">
              {pending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
              Log {selectedCount} to {mealType}
            </Button>
          </div>
        )}
      </div>

      {/* Custom quick entry */}
      <form onSubmit={handleQuickAdd} className="flex flex-wrap gap-2 items-end p-3 rounded-xl border border-dashed border-border/50">
        <p className="w-full text-xs font-medium text-muted-foreground">Or log custom food</p>
        <input
          value={quickName}
          onChange={(e) => setQuickName(e.target.value)}
          placeholder="Food name"
          className="flex-1 min-w-[120px] text-sm rounded-lg border border-border/50 px-3 py-2"
        />
        <input
          type="number"
          value={quickCal}
          onChange={(e) => setQuickCal(e.target.value)}
          placeholder="Cal"
          className="w-20 text-sm rounded-lg border border-border/50 px-2 py-2"
        />
        <input
          type="number"
          value={quickProtein}
          onChange={(e) => setQuickProtein(e.target.value)}
          placeholder="Protein"
          className="w-20 text-sm rounded-lg border border-border/50 px-2 py-2"
        />
        <Button type="submit" size="sm" variant="outline" disabled={pending || !quickName || !quickCal}>
          Add
        </Button>
      </form>

      {/* Timeline by meal type */}
      <div className="space-y-2">
        <p className="text-sm font-semibold">Today&apos;s log</p>
        {MEAL_TYPES.map((mt) => {
          const items = mealsByType[mt.id];
          const total = items.reduce((s, m) => s + m.calories, 0);
          const open = expandedMeal === mt.id;
          return (
            <div key={mt.id} className="rounded-xl border border-border/40 overflow-hidden">
              <button
                type="button"
                onClick={() => setExpandedMeal(open ? null : mt.id)}
                className="w-full flex items-center justify-between px-3 py-2.5 bg-muted/20 hover:bg-muted/40 text-sm"
              >
                <span>
                  {mt.emoji} {mt.label}
                  <span className="text-muted-foreground ml-2 text-xs">
                    {items.length} items · {total} kcal
                  </span>
                </span>
                {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {open && (
                <div className="divide-y divide-border/30">
                  {items.length === 0 && (
                    <p className="px-3 py-4 text-xs text-muted-foreground">Nothing logged yet.</p>
                  )}
                  {items.map((m) => (
                    <div key={m.id} className="flex items-center justify-between px-3 py-2 text-sm">
                      <div>
                        <span className="font-medium">{m.name}</span>
                        {m.servingLabel && (
                          <span className="text-muted-foreground text-xs ml-1">({m.servingLabel})</span>
                        )}
                        {m.quantity !== 1 && (
                          <span className="text-muted-foreground text-xs ml-1">×{m.quantity}</span>
                        )}
                        <p className="text-[10px] text-muted-foreground">
                          {m.calories} kcal · {m.protein}g P
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(m.id)}
                        className="p-1.5 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CategoryChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2.5 py-1 rounded-full text-[10px] font-medium border transition-colors ${
        active
          ? "border-primary bg-primary/10 text-primary"
          : "border-border/50 text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}
