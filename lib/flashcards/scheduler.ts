import { SM2_EASE_MIN, SM2_EASE_MAX } from "./schemas";

export interface SM2Result {
  interval: number;  // new interval in days
  ease: number;      // new ease factor
  reps: number;      // new consecutive correct count
  due: string;       // next review date (ISO)
}

/**
 * SM-2 spaced repetition algorithm.
 *
 * quality: 0 = forgot, 1-3 = difficult/struggled, 4 = correct after hesitation, 5 = perfect
 * Reference: https://www.supermemo.com/en/archives1990-2015/english/ol/sm2
 */
export function sm2(
  quality: number,
  previousInterval: number,
  previousEase: number,
  previousReps: number,
): SM2Result {
  // Clamp quality
  const q = Math.max(0, Math.min(5, quality));

  let ease = previousEase;
  let interval = previousInterval;
  let reps = previousReps;

  if (q < 3) {
    // Failed — reset
    reps = 0;
    interval = 1;
  } else {
    // Passed
    reps++;

    if (reps === 1) {
      interval = 1;
    } else if (reps === 2) {
      interval = 6;
    } else {
      interval = Math.round(previousInterval * ease);
    }
  }

  // Update ease factor
  ease = ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  ease = Math.max(SM2_EASE_MIN, Math.min(SM2_EASE_MAX, ease));

  // Calculate next due date
  const due = new Date();
  due.setDate(due.getDate() + interval);
  due.setHours(0, 0, 0, 0);

  return {
    interval,
    ease: Math.round(ease * 100) / 100,
    reps,
    due: due.toISOString().split("T")[0]!,
  };
}

/**
 * Check if a card is due for review (due date <= today).
 */
export function isDue(dueDate: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate + "T00:00:00");
  return due <= today;
}
