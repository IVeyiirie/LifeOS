import { apiFetch } from "../client";
import type { Flashcard } from "@lifeos/shared";

export async function getDueCards(): Promise<{ cards: Flashcard[] }> {
  return apiFetch("/api/flashcards/review");
}

export async function reviewCard(
  cardId: string,
  quality: number,
): Promise<void> {
  await apiFetch("/api/flashcards/review", {
    method: "POST",
    body: JSON.stringify({ cardId, quality }),
  });
}
