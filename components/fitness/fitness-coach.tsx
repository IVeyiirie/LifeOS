"use client";

import { useState } from "react";
import { Bot, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FitnessCoachResponse } from "@/lib/fitness/fitness-ai";
import type { FoodItem, MealType } from "@/lib/fitness/schemas";

const QUICK_QUESTIONS = [
  "What should I eat next to hit my calories?",
  "I'm 500 kcal short — suggest a snack",
  "Best post-workout meal from my foods?",
  "Am I on track for 60kg this week?",
];

type Props = {
  date: string;
  foods: FoodItem[];
  pending: boolean;
  onApplySuggestion: (foodIds: string[], mealType: MealType) => Promise<void>;
};

export function FitnessCoach({ date, foods, pending, onApplySuggestion }: Props) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [coach, setCoach] = useState<FitnessCoachResponse | null>(null);

  async function ask(customQuestion?: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/fitness/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, question: customQuestion ?? question }),
      });
      if (!res.ok) throw new Error("Failed");
      setCoach(await res.json());
    } catch {
      setCoach({
        summary: "Coach is unavailable — check DEEPSEEK_API_KEY.",
        suggestions: [],
        tip: "Log meals manually on the Meals tab.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Bot className="w-5 h-5 text-primary" />
        <h2 className="font-semibold">Fitness Coach</h2>
        <span className="text-xs text-muted-foreground">AI · 60kg bulking</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => {
              setQuestion(q);
              void ask(q);
            }}
            className="text-left text-xs px-3 py-2 rounded-lg border border-border/50 bg-background/80 hover:bg-muted/50 max-w-xs"
          >
            {q}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask anything about nutrition, meals, or your 60kg goal…"
          className="flex-1 text-sm rounded-lg border border-border/50 bg-background px-3 py-2"
          onKeyDown={(e) => e.key === "Enter" && void ask()}
        />
        <Button size="sm" disabled={loading} onClick={() => ask()} className="gap-1.5 shrink-0">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          Ask
        </Button>
      </div>

      {coach && (
        <div className="space-y-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm leading-relaxed">{coach.summary}</p>
          {coach.suggestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Suggested actions
              </p>
              {coach.suggestions.map((s) => (
                <div
                  key={s.id}
                  className="flex items-start justify-between gap-3 p-3 rounded-lg border border-border/40 bg-background/60"
                >
                  <div>
                    <p className="text-sm font-medium">{s.label}</p>
                    <p className="text-xs text-muted-foreground">{s.detail}</p>
                    {s.caloriesEstimate != null && (
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        ~{s.caloriesEstimate} kcal · {s.mealType}
                      </p>
                    )}
                  </div>
                  {s.foodIds && s.foodIds.length > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="shrink-0 h-8 text-xs"
                      disabled={pending}
                      onClick={() =>
                        onApplySuggestion(s.foodIds!, (s.mealType as MealType) ?? "snack")
                      }
                    >
                      Log it
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground border-t border-border/30 pt-3">
            💡 {coach.tip}
          </p>
        </div>
      )}

      <p className="text-[10px] text-muted-foreground">
        Coach uses your logged meals, weight, and food database. {foods.length} foods available.
      </p>
    </div>
  );
}
