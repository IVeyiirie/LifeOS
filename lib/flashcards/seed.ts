import { createCard, listCards } from "./fs";

export async function seedDefaultFlashcards(): Promise<void> {
  const existing = await listCards();
  if (existing.length > 0) return;

  await createCard({
    front: "What is the capital of France?",
    back: "Paris",
    deck: "default",
    tags: ["geography"],
  });
}
