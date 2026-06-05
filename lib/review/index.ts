import { getDueCards } from "@/lib/flashcards";
import { listHabits, getLog } from "@/lib/habits";
import { listNoteFiles, readNoteFile } from "@/lib/notes/fs";
import { todayLocalDateKey } from "@/lib/dates/local";

export interface DailyReview {
  dueCards: { id: string; front: string; deck: string }[];
  remainingHabits: { slug: string; title: string; icon: string; frequency: string }[];
  completedHabits: number;
  totalHabits: number;
  randomNote: { slug: string; title: string; snippet: string } | null;
}

/**
 * Aggregate everything needed for the daily review page.
 */
export async function getDailyReview(): Promise<DailyReview> {
  const today = todayLocalDateKey();

  // Due flashcards
  const cards = await getDueCards();
  const dueCards = cards.map((c) => ({
    id: c.id,
    front: c.front,
    deck: c.deck,
  }));

  // Habits for today
  const habits = await listHabits();
  const todayLogs = await getLog(today);
  const completedSlugs = new Set(
    todayLogs.filter((l) => l.completed).map((l) => l.habitSlug),
  );

  const remainingHabits = habits
    .filter((h) => !completedSlugs.has(h.slug))
    .filter((h) => h.frequency === "daily") // only daily habits for the review
    .map((h) => ({
      slug: h.slug,
      title: h.title,
      icon: h.icon,
      frequency: h.frequency,
    }));

  const completedHabits = habits.filter((h) => completedSlugs.has(h.slug)).length;
  const totalHabits = habits.length;

  // Random note for serendipitous discovery
  const allNotes = await listNoteFiles();
  let randomNote: DailyReview["randomNote"] = null;

  if (allNotes.length > 0) {
    const randomIndex = Math.floor(Math.random() * allNotes.length);
    const picked = allNotes[randomIndex]!;
    const full = await readNoteFile(picked.slug);
    if (full) {
      const snippet = full.content
        .replace(/^#\s+.+$/m, "")
        .replace(/\[\[([^\]]+)\]\]/g, "$1")
        .trim()
        .slice(0, 200)
        .replace(/\n/g, " ");
      randomNote = {
        slug: picked.slug,
        title: picked.title,
        snippet: snippet || "Open to read...",
      };
    }
  }

  return {
    dueCards,
    remainingHabits,
    completedHabits,
    totalHabits,
    randomNote,
  };
}
