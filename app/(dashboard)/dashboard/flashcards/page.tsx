import Link from "next/link";
import { ArrowLeft, Brain, Plus, ArrowRight, Layers } from "lucide-react";
import { listCards, listDecks, getDueCards } from "@/lib/flashcards";

export default async function FlashcardsPage({
  searchParams,
}: {
  searchParams?: Promise<{ deck?: string }>;
}) {
  const params = searchParams ? await searchParams : {};
  const activeDeck = params?.deck;

  const [cards, decks, dueCards] = await Promise.all([
    listCards(activeDeck),
    listDecks(),
    getDueCards(),
  ]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg hover:bg-muted/60 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary" />
              <h1 className="text-2xl font-bold tracking-tight">Flashcards</h1>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              {cards.length} card{cards.length !== 1 ? "s" : ""} across{" "}
              {decks.length} deck{decks.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {dueCards.length > 0 && (
            <Link
              href="/dashboard/flashcards/review"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-success/10 text-success text-sm font-medium hover:bg-success/20 transition-colors"
            >
              <Brain className="w-4 h-4" />
              Review {dueCards.length}
            </Link>
          )}
          <Link
            href="/dashboard/flashcards/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            New Card
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-4 rounded-xl border border-border/50 bg-card/50">
          <p className="text-xs text-muted-foreground mb-1">Total Cards</p>
          <p className="text-2xl font-bold">{cards.length}</p>
        </div>
        <div className="p-4 rounded-xl border border-border/50 bg-card/50">
          <p className="text-xs text-muted-foreground mb-1">Due Now</p>
          <p className="text-2xl font-bold text-warning">{dueCards.length}</p>
        </div>
        <div className="p-4 rounded-xl border border-border/50 bg-card/50">
          <p className="text-xs text-muted-foreground mb-1">Decks</p>
          <p className="text-2xl font-bold">{decks.length}</p>
        </div>
      </div>

      {/* Decks */}
      {decks.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Decks
          </h2>
          <div className="grid gap-3">
            {decks.map((deck) => {
              const deckCards = cards.filter((c) => c.deck === deck);
              const dueInDeck = dueCards.filter((c) => c.deck === deck).length;
              return (
                <Link
                  key={deck}
                  href={`/dashboard/flashcards?deck=${deck}`}
                  className="group flex items-center justify-between p-4 rounded-xl border border-border/50 bg-card/50 card-hover"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Layers className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{deck}</p>
                      <p className="text-xs text-muted-foreground">
                        {deckCards.length} card{deckCards.length !== 1 ? "s" : ""}
                        {dueInDeck > 0 && (
                          <span className="text-warning ml-2">
                            {dueInDeck} due
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Empty state */}
      {cards.length === 0 && (
        <div className="text-center py-16 rounded-xl border border-dashed border-border/60">
          <Brain className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <h2 className="text-lg font-semibold mb-1">No flashcards yet</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Create flashcards to start reviewing
          </p>
          <Link
            href="/dashboard/flashcards/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Create your first card
          </Link>
        </div>
      )}
    </div>
  );
}
