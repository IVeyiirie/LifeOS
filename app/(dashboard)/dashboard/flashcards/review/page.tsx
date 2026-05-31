"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, Brain } from "lucide-react";
import SRSReviewCard from "@/components/flashcards/srs-review-card";
import SRSSessionStats from "@/components/flashcards/srs-session-stats";
import type { Grade } from "@/components/flashcards/srs-review-card";
import type { SessionStats } from "@/components/flashcards/srs-session-stats";

interface DueCard {
  id: string;
  front: string;
  back: string;
  deck: string;
}

type Phase = "loading" | "reviewing" | "complete" | "empty";

export default function ReviewPage() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [cards, setCards] = useState<DueCard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stats, setStats] = useState<SessionStats>({
    total: 0,
    reviewed: 0,
    grades: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    averageGrade: 0,
    startTime: Date.now(),
  });
  const [skippedIds, setSkippedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchDueCards();
  }, []);

  async function fetchDueCards() {
    try {
      const res = await fetch("/api/flashcards/review");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const dueCards: DueCard[] = data.cards ?? [];
      if (dueCards.length === 0) {
        setPhase("empty");
      } else {
        setCards(dueCards);
        setStats(prev => ({ ...prev, total: dueCards.length }));
        setPhase("reviewing");
      }
    } catch {
      setPhase("empty");
    }
  }

  const handleGrade = useCallback(async (cardId: string, quality: Grade) => {
    // Send grade to API
    try {
      await fetch(`/api/flashcards/${cardId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quality }),
      });
    } catch { /* offline - grade lost */ }

    setStats(prev => {
      const newGrades = { ...prev.grades };
      newGrades[quality] = (newGrades[quality] ?? 0) + 1;
      const totalGradeSum = Object.entries(newGrades).reduce((s, [g, c]) => s + parseInt(g) * c, 0);
      const totalCount = prev.reviewed + 1;
      return {
        ...prev,
        reviewed: totalCount,
        grades: newGrades,
        averageGrade: totalCount > 0 ? Math.round((totalGradeSum / totalCount) * 10) / 10 : 0,
      };
    });

    // Move to next card
    const visibleCards = cards.filter((_, i) => !skippedIds.has(cards[i]!.id));
    const nextIndex = currentIndex + 1;
    if (nextIndex >= visibleCards.length) {
      setPhase("complete");
    } else {
      setCurrentIndex(nextIndex);
    }
  }, [currentIndex, cards, skippedIds]);

  const handleSkip = useCallback((_cardId: string) => {
    setSkippedIds(prev => new Set(prev).add(_cardId));
    const visibleCards = cards.filter((_, i) => !skippedIds.has(cards[i]!.id));
    const nextIndex = currentIndex + 1;
    if (nextIndex >= visibleCards.length) {
      setPhase("complete");
    } else {
      setCurrentIndex(nextIndex);
    }
  }, [currentIndex, cards, skippedIds]);

  const handleRestart = useCallback(() => {
    setCurrentIndex(0);
    setSkippedIds(new Set());
    setStats({
      total: cards.length,
      reviewed: 0,
      grades: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      averageGrade: 0,
      startTime: Date.now(),
    });
    setPhase("reviewing");
  }, [cards]);

  const handleFinish = useCallback(() => {
    setPhase("empty");
    fetchDueCards();
  }, []);

  if (phase === "loading") {
    return (
      <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
        <Link
          href="/dashboard/flashcards"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to flashcards
        </Link>
        <div className="space-y-4">
          <div className="h-8 w-48 bg-muted rounded animate-pulse" />
          <div className="h-[200px] bg-muted/50 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (phase === "empty") {
    return (
      <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
        <Link
          href="/dashboard/flashcards"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to flashcards
        </Link>
        <div className="text-center py-16">
          <h2 className="text-xl font-semibold">All caught up! </h2>
          <p className="text-muted-foreground mt-2">No cards due for review right now.</p>
        </div>
      </div>
    );
  }

  if (phase === "complete") {
    return (
      <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
        <Link
          href="/dashboard/flashcards"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to flashcards
        </Link>
        <SRSSessionStats stats={stats} onFinish={handleFinish} onRestart={handleRestart} />
      </div>
    );
  }

  const visibleCards = cards.filter((_, i) => !skippedIds.has(cards[i]!.id));
  const currentCard = visibleCards[currentIndex];

  if (!currentCard) {
    return (
      <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
        <Link
          href="/dashboard/flashcards"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to flashcards
        </Link>
        <SRSSessionStats stats={stats} onFinish={handleFinish} onRestart={handleRestart} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
      <Link
        href="/dashboard/flashcards"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to flashcards
      </Link>

      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Brain className="w-5 h-5 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Review</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Card {currentIndex + 1} of {visibleCards.length}
          </p>
        </div>
        <div className="text-xs text-muted-foreground">
          {stats.reviewed} reviewed
        </div>
      </div>

      <SRSReviewCard
        key={currentCard.id}
        id={currentCard.id}
        front={currentCard.front}
        back={currentCard.back}
        deck={currentCard.deck}
        onGrade={handleGrade}
        onSkip={handleSkip}
      />
    </div>
  );
}
