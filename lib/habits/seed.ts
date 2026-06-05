import { listHabits, writeHabit } from "./fs";

export async function seedDefaultHabits(): Promise<void> {
  const existing = await listHabits();
  if (existing.length > 0) return;

  const now = new Date().toISOString();
  await writeHabit({
    title: "Morning stretch",
    slug: "morning-stretch",
    description: "5 minutes of stretching after waking up",
    frequency: "daily",
    target: 1,
    icon: "🧘",
    color: "#10B981",
    created: now,
    updated: now,
  });
}
