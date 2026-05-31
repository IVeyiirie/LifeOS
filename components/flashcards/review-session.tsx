"use client";

import { useRouter } from "next/navigation";
import FlashcardDeck from "./flashcard-deck";
import type { Flashcard } from "@/lib/flashcards";

interface ReviewSessionProps {
  cards: Flashcard[];
}

export default function ReviewSession({ cards }: ReviewSessionProps) {
  const router = useRouter();

  const handleReview = async (id: string, quality: number) => {
    const res = await fetch("/api/flashcards/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, quality }),
    });

    if (res.ok) {
      router.refresh();
    }
  };

  return <FlashcardDeck cards={cards} onReview={handleReview} />;
}
