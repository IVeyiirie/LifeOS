"use client";

import { useState, useCallback } from "react";
import { RotateCcw, Check, X, HelpCircle, Star, ThumbsDown, ThumbsUp } from "lucide-react";

export type Grade = 0 | 1 | 2 | 3 | 4 | 5;

export interface SRSReviewCardProps {
  id: string;
  front: string;
  back: string;
  deck: string;
  onGrade: (cardId: string, quality: Grade) => void;
  onSkip: (cardId: string) => void;
}

export default function SRSReviewCard({ id, front, back, deck, onGrade, onSkip }: SRSReviewCardProps) {
  const [showAnswer, setShowAnswer] = useState(false);

  const handleGrade = useCallback((quality: Grade) => {
    onGrade(id, quality);
    setShowAnswer(false);
  }, [id, onGrade]);

  const handleSkip = useCallback(() => {
    onSkip(id);
    setShowAnswer(false);
  }, [id, onSkip]);

  const gradeButtons: { grade: Grade; label: string; icon: React.ReactNode; color: string; desc: string }[] = [
    { grade: 0, label: "Blackout", icon: <X className="w-4 h-4" />, color: "bg-red-500/10 text-red-500 hover:bg-red-500/20", desc: "Complete blackout" },
    { grade: 1, label: "Forgot", icon: <ThumbsDown className="w-4 h-4" />, color: "bg-orange-500/10 text-orange-500 hover:bg-orange-500/20", desc: "Incorrect, but familiar" },
    { grade: 2, label: "Hard", icon: <HelpCircle className="w-4 h-4" />, color: "bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20", desc: "Recalled with difficulty" },
    { grade: 3, label: "Good", icon: <Check className="w-4 h-4" />, color: "bg-green-500/10 text-green-500 hover:bg-green-500/20", desc: "Recalled correctly" },
    { grade: 4, label: "Easy", icon: <ThumbsUp className="w-4 h-4" />, color: "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20", desc: "Recalled easily" },
    { grade: 5, label: "Perfect", icon: <Star className="w-4 h-4" />, color: "bg-purple-500/10 text-purple-500 hover:bg-purple-500/20", desc: "Instant recall" },
  ];

  return (
    <div className="space-y-6">
      {/* Deck label */}
      <div className="text-xs text-muted-foreground uppercase tracking-wider">{deck}</div>

      {/* Card front */}
      <div className="rounded-xl border border-border/50 bg-card/50 p-6 min-h-[200px] flex items-center justify-center">
        <p className="text-lg font-medium text-center leading-relaxed">{front}</p>
      </div>

      {/* Reveal answer button */}
      {!showAnswer ? (
        <button
          onClick={() => setShowAnswer(true)}
          className="w-full py-3 rounded-xl bg-primary/10 text-primary font-medium hover:bg-primary/20 transition-colors"
        >
          Show Answer
        </button>
      ) : (
        <>
          {/* Card back */}
          <div className="rounded-xl border border-border/50 bg-muted/30 p-6 min-h-[120px]">
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{back}</p>
          </div>

          {/* Grade buttons */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">How well did you know it?</p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {gradeButtons.map((btn) => (
                <button
                  key={btn.grade}
                  onClick={() => handleGrade(btn.grade)}
                  className={`flex flex-col items-center gap-1 p-3 rounded-xl transition-colors ${btn.color}`}
                  title={btn.desc}
                >
                  {btn.icon}
                  <span className="text-[10px] font-medium leading-tight">{btn.label}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Skip */}
      <button
        onClick={handleSkip}
        className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
      >
        Skip this card
      </button>
    </div>
  );
}
