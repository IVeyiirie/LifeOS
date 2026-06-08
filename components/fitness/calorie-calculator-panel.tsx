"use client";

import { useState } from "react";
import { Calculator, Flame, Loader2, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ACTIVITY_LEVELS,
  CALORIE_GOALS,
} from "@/lib/fitness/calorie-calculator";
import type {
  ActivityLevel,
  CalorieGoal,
  CalculatorResult,
  FitnessSettings,
  Sex,
} from "@/lib/fitness/schemas";

type Props = {
  settings: FitnessSettings;
  pending: boolean;
  onCalculate: (input: Record<string, unknown>, saveToSettings?: boolean) => Promise<{
    result: CalculatorResult;
    settings?: FitnessSettings;
  } | null>;
};

export function CalorieCalculatorPanel({ settings, pending, onCalculate }: Props) {
  const [age, setAge] = useState(String(settings.age ?? 25));
  const [sex, setSex] = useState<Sex>(settings.sex ?? "male");
  const [heightCm, setHeightCm] = useState(String(settings.heightCm ?? 175));
  const [weightKg, setWeightKg] = useState(String(settings.weightKg ?? settings.targetWeightKg ?? 70));
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    settings.activityLevel ?? "moderate",
  );
  const [goalType, setGoalType] = useState<CalorieGoal>(settings.goalType ?? "bulk");
  const [result, setResult] = useState<CalculatorResult | null>(settings.calculatorResult ?? null);

  async function runCalc(saveToSettings = false) {
    const input = {
      age: parseInt(age, 10),
      sex,
      heightCm: parseFloat(heightCm),
      weightKg: parseFloat(weightKg),
      activityLevel,
      goalType,
      saveToSettings,
    };
    const res = await onCalculate(input, saveToSettings);
    if (res?.result) setResult(res.result);
  }

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-xl border border-border/50 bg-card/30 space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-chart-2" />
          <h2 className="font-semibold">TDEE & calorie calculator</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          Mifflin-St Jeor BMR with activity multipliers. Adjusts for your goal type.
        </p>

        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Age">
            <input
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full text-sm rounded-lg border border-border/50 px-3 py-2"
            />
          </Field>
          <Field label="Sex">
            <select
              value={sex}
              onChange={(e) => setSex(e.target.value as Sex)}
              className="w-full text-sm rounded-lg border border-border/50 px-3 py-2"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </Field>
          <Field label="Height (cm)">
            <input
              type="number"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="w-full text-sm rounded-lg border border-border/50 px-3 py-2"
            />
          </Field>
          <Field label="Weight (kg)">
            <input
              type="number"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="w-full text-sm rounded-lg border border-border/50 px-3 py-2"
            />
          </Field>
        </div>

        <Field label="Activity level">
          <select
            value={activityLevel}
            onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
            className="w-full text-sm rounded-lg border border-border/50 px-3 py-2"
          >
            {ACTIVITY_LEVELS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label} — {a.description}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Goal">
          <div className="flex flex-wrap gap-1.5">
            {CALORIE_GOALS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGoalType(g.id)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  goalType === g.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                {g.label}
                <span className="text-[10px] ml-1 opacity-70">({g.adjustment})</span>
              </button>
            ))}
          </div>
        </Field>

        <Button
          type="button"
          disabled={pending || !age || !heightCm || !weightKg}
          onClick={() => runCalc(false)}
          className="gap-1.5"
        >
          {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
          Calculate
        </Button>
      </div>

      {result && (
        <div className="grid sm:grid-cols-2 gap-3">
          <ResultCard icon={Flame} label="BMR" value={`${result.bmr} kcal`} sub="Basal metabolic rate" />
          <ResultCard icon={Flame} label="TDEE" value={`${result.tdee} kcal`} sub="Maintenance calories" />
          <ResultCard icon={Target} label="Target calories" value={`${result.calorieTarget} kcal`} sub="Adjusted for goal" highlight />
          <ResultCard icon={Target} label="Protein target" value={`${result.proteinTargetG}g`} sub="Recommended daily" highlight />
          {(result.carbsG != null || result.fatG != null) && (
            <div className="sm:col-span-2 p-3 rounded-xl border border-border/40 bg-muted/20 text-xs text-muted-foreground">
              Suggested macros (after protein): ~{result.carbsG}g carbs · ~{result.fatG}g fat
            </div>
          )}
        </div>
      )}

      {result && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl border border-primary/30 bg-primary/5">
          <div>
            <p className="text-sm font-medium">Apply to daily targets?</p>
            <p className="text-xs text-muted-foreground">
              Sets calorie target to {result.calorieTarget} kcal and protein to {result.proteinTargetG}g
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            disabled={pending}
            onClick={() => runCalc(true)}
          >
            Apply to targets
          </Button>
        </div>
      )}

      <div className="p-3 rounded-xl border border-dashed border-border/40 text-xs text-muted-foreground">
        Current targets: {settings.calorieTarget} kcal · {settings.proteinTargetG}g protein
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground mb-1 block">{label}</label>
      {children}
    </div>
  );
}

function ResultCard({
  icon: Icon,
  label,
  value,
  sub,
  highlight,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div className={`p-4 rounded-xl border ${highlight ? "border-primary/40 bg-primary/5" : "border-border/50 bg-card/40"}`}>
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
        <Icon className="w-3 h-3" />
        {label}
      </div>
      <p className="text-xl font-bold">{value}</p>
      <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>
    </div>
  );
}
