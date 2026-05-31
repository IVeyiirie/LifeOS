"use client";

import { useState } from "react";
import { Sparkles, Loader2, Plus, Check, Brain, X } from "lucide-react";

interface FlashcardPreview {
  front: string;
  back: string;
}

interface GenerateFlashcardsPanelProps {
  slug: string;
}

export default function GenerateFlashcardsPanel({ slug }: GenerateFlashcardsPanelProps) {
  const [cards, setCards] = useState<FlashcardPreview[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setCards(null);
    setAdded(false);

    try {
      const res = await fetch(`/api/notes/${slug}/generate-flashcards`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      const data = await res.json();
      setCards(data.cards);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  const handleAddAll = async () => {
    if (!cards || cards.length === 0) return;
    setAdding(true);

    try {
      await Promise.all(
        cards.map((card) =>
          fetch("/api/flashcards", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              front: card.front,
              back: card.back,
              deck: "generated",
              tags: ["generated", `from:${slug}`],
            }),
          }),
        ),
      );
      setAdded(true);
    } catch {
      setError("Failed to add some cards");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">Flashcards</span>
        </div>
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          {loading ? "Generating..." : "Generate from Note"}
        </button>
      </div>

      {error && (
        <div className="text-xs text-destructive bg-destructive/10 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      {cards && cards.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            {cards.length} card{cards.length !== 1 ? "s" : ""} generated
          </p>
          <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
            {cards.map((card, i) => (
              <div
                key={i}
                className="rounded-lg border border-border/30 bg-background/50 p-3 text-xs space-y-1"
              >
                <p className="font-medium text-foreground/90">{card.front}</p>
                <p className="text-muted-foreground">{card.back}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAddAll}
              disabled={adding || added}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {adding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : added ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              {adding ? "Adding..." : added ? "Added!" : "Add All to Deck"}
            </button>
            <button
              onClick={() => { setCards(null); setError(null); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/50 text-muted-foreground text-xs font-medium hover:text-foreground transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              Dismiss
            </button>
          </div>
        </div>
      )}

      {cards && cards.length === 0 && !loading && (
        <p className="text-xs text-muted-foreground">No cards could be generated from this note.</p>
      )}
    </div>
  );
}
