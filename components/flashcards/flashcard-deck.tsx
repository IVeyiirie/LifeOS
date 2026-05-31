"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw, Check, X } from "lucide-react";
import type { Flashcard } from "@/lib/flashcards";

interface FlashcardDeckProps {
  cards: Flashcard[];
  onReview: (id: string, quality: number) => Promise<void>;
}

export default function FlashcardDeck({ cards, onReview }: FlashcardDeckProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const currentCard = cards[currentIndex];
  const isDone = currentIndex >= cards.length || cards.length === 0;

  const handleRate = async (quality: number) => {
    if (!currentCard || reviewing) return;
    setReviewing(true);
    try {
      await onReview(currentCard.id, quality);
      setFlipped(false);
      setCurrentIndex((i) => i + 1);
    } finally {
      setReviewing(false);
    }
  };

  if (!currentCard || isDone) {
    return (
      <div className="text-center py-16 rounded-xl border border-dashed border-border/60 bg-card/30">
        <Check className="w-12 h-12 text-success mx-auto mb-4" />
        <h2 className="text-lg font-semibold mb-1">Review Complete!</h2>
        <p className="text-sm text-muted-foreground">
          {cards.length > 0
            ? `You reviewed ${cards.length} card${cards.length !== 1 ? "s" : ""}`
            : "No cards due for review"}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      {/* Progress */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Card {currentIndex + 1} of {cards.length}
        </span>
        <span className="font-mono text-xs">
          {Math.round(((currentIndex) / cards.length) * 100)}%
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-primary"
          initial={{ width: 0 }}
          animate={{
            width: `${(currentIndex / cards.length) * 100}%`,
          }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentCard.id + (flipped ? "-back" : "-front")}
          initial={{ opacity: 0, rotateY: flipped ? -90 : 90 }}
          animate={{ opacity: 1, rotateY: 0 }}
          exit={{ opacity: 0, rotateY: flipped ? 90 : -90 }}
          transition={{ duration: 0.25 }}
          className="min-h-[280px] cursor-pointer"
          onClick={() => !flipped && setFlipped(true)}
        >
          <div className="h-full p-8 rounded-2xl border border-border/50 bg-card/50 flex flex-col items-center justify-center text-center">
            {!flipped ? (
              <>
                <p className="text-xs text-muted-foreground mb-4 uppercase tracking-wider">
                  Front
                </p>
                <p className="text-xl font-medium leading-relaxed">
                  {currentCard.front}
                </p>
                <p className="text-xs text-muted-foreground mt-6 flex items-center gap-1">
                  <RotateCcw className="w-3 h-3" />
                  Click to reveal
                </p>
              </>
            ) : (
              <>
                <p className="text-xs text-muted-foreground mb-4 uppercase tracking-wider">
                  Back
                </p>
                <p className="text-lg leading-relaxed whitespace-pre-wrap">
                  {currentCard.back}
                </p>
              </>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Rating buttons */}
      {flipped && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-5 gap-2"
        >
          {[
            { label: "Again", quality: 0, color: "bg-destructive/10 text-destructive hover:bg-destructive/20" },
            { label: "Hard", quality: 2, color: "bg-warning/10 text-warning hover:bg-warning/20" },
            { label: "Good", quality: 3, color: "bg-chart-2/10 text-chart-2 hover:bg-chart-2/20" },
            { label: "Easy", quality: 4, color: "bg-success/10 text-success hover:bg-success/20" },
            { label: "Perfect", quality: 5, color: "bg-primary/10 text-primary hover:bg-primary/20" },
          ].map((btn) => (
            <button
              key={btn.quality}
              onClick={() => handleRate(btn.quality)}
              disabled={reviewing}
              className={`py-2 px-1 rounded-lg text-xs font-medium transition-all ${btn.color} disabled:opacity-50`}
            >
              {btn.label}
            </button>
          ))}
        </motion.div>
      )}
    </div>
  );
}
