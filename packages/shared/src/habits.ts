/** A tracked habit */
export interface Habit {
  slug: string;
  title: string;
  description: string;
  streak?: StreakInfo;
}

/** Streak counters for a habit */
export interface StreakInfo {
  current: number;
  longest: number;
  total: number;
}

/** A single habit log entry */
export interface HabitLog {
  date: string;
  habitSlug: string;
  completed: boolean;
  count: number;
  note: string;
  mood?: number;
}

/** Aggregated mood data point for trend charts */
export interface MoodTrendPoint {
  date: string;
  mood: number;
  count: number;
}
