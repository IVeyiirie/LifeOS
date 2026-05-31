"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Loader2, Flame, Smile, Meh, Frown } from "lucide-react";
import type { Habit } from "@/lib/habits";

interface HabitCardProps {
  habit: Habit;
  initialCompleted?: boolean;
  streak?: { current: number; longest: number; total: number };
}

const MOOD_OPTIONS = [
  { value: 1, label: "1", icon: Frown },
  { value: 2, label: "2", icon: Frown },
  { value: 3, label: "3", icon: Frown },
  { value: 4, label: "4", icon: Meh },
  { value: 5, label: "5", icon: Meh },
  { value: 6, label: "6", icon: Meh },
  { value: 7, label: "7", icon: Smile },
  { value: 8, label: "8", icon: Smile },
  { value: 9, label: "9", icon: Smile },
  { value: 10, label: "10", icon: Smile },
];

export default function HabitCard({
  habit,
  initialCompleted = false,
  streak,
}: HabitCardProps) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [logging, setLogging] = useState(false);
  const [showMood, setShowMood] = useState(false);
  const [mood, setMood] = useState<number | null>(null);

  const toggleLog = async (selectedMood?: number | null) => {
    setLogging(true);
    try {
      const today = new Date().toISOString().split("T")[0]!;
      const body: Record<string, unknown> = {
        date: today,
        completed: !completed,
        count: 1,
      };
      if (selectedMood != null) {
        body.mood = selectedMood;
      }
      const res = await fetch(`/api/habits/${habit.slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setCompleted(!completed);
        setShowMood(false);
      }
    } catch (err) {
      console.error("Failed to log habit:", err);
    } finally {
      setLogging(false);
    }
  };

  const handleToggleClick = () => {
    if (!completed) {
      // If not completed, show mood picker first
      if (showMood) {
        // Already showing mood — toggle with mood
        toggleLog(mood);
      } else {
        setShowMood(true);
      }
    } else {
      // If already completed, just uncheck (no mood needed)
      toggleLog(null);
    }
  };

  const MoodIcon = mood != null ? MOOD_OPTIONS[mood - 1]?.icon ?? Meh : Meh;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`p-4 rounded-xl border transition-all duration-200 card-hover ${
        completed
          ? "border-success/30 bg-success/5"
          : "border-border/50 bg-card/50"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xl">{habit.icon}</span>
          <div className="min-w-0">
            <p className="font-medium truncate">{habit.title}</p>
            <p className="text-xs text-muted-foreground capitalize">
              {habit.frequency}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {streak && streak.current > 0 && (
            <div className="flex items-center gap-1 text-xs font-medium text-warning">
              <Flame className="w-3.5 h-3.5" />
              {streak.current}
            </div>
          )}

          <button
            onClick={handleToggleClick}
            disabled={logging}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 ${
              completed
                ? "bg-success text-white"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            {logging ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : completed ? (
              <Check className="w-4 h-4" />
            ) : null}
          </button>
        </div>
      </div>

      {/* Inline mood selector */}
      {showMood && !completed && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="mt-3 pt-3 border-t border-border/30"
        >
          <div className="flex items-center gap-2 mb-2">
            <MoodIcon className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground">
              How are you feeling?
            </span>
            {mood != null && (
              <span className="text-xs font-bold">{mood}/10</span>
            )}
          </div>
          <div className="flex gap-1">
            {MOOD_OPTIONS.map((opt) => {
              const isSelected = mood === opt.value;
              let bgColor = "bg-muted/50 hover:bg-muted";
              if (isSelected) {
                if (opt.value >= 7) bgColor = "bg-success/20 text-success";
                else if (opt.value >= 4) bgColor = "bg-warning/20 text-warning";
                else bgColor = "bg-destructive/20 text-destructive";
              }
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setMood(opt.value);
                    // Auto-submit after selecting mood
                    toggleLog(opt.value);
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-[10px] font-medium transition-all duration-150 ${bgColor}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <div className="flex justify-center mt-1">
            <button
              type="button"
              onClick={() => toggleLog(null)}
              className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
            >
              Log without mood
            </button>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
