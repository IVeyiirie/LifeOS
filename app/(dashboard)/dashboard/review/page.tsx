import Link from "next/link";
import { ArrowLeft, Sparkles, Brain, Activity, BookOpen, ArrowRight } from "lucide-react";
import { getDailyReview } from "@/lib/review";
import FocusTimer from "@/components/review/focus-timer";

export default async function ReviewPage() {
  const review = await getDailyReview();

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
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
              <Sparkles className="w-5 h-5 text-primary" />
              <h1 className="text-2xl font-bold tracking-tight">Daily Review</h1>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              {new Date().toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left column */}
        <div className="space-y-6">
          {/* Flashcards due */}
          <div className="rounded-xl border border-border/50 bg-card/50 p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Brain className="w-4 h-4 text-primary" />
                <h2 className="font-semibold">Flashcards Due</h2>
              </div>
              <span className="text-xs font-medium text-muted-foreground px-2 py-0.5 rounded-full bg-muted">
                {review.dueCards.length}
              </span>
            </div>

            {review.dueCards.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                All caught up! No cards due.
              </p>
            ) : (
              <div className="space-y-2">
                {review.dueCards.slice(0, 5).map((card) => (
                  <div
                    key={card.id}
                    className="p-2.5 rounded-lg bg-muted/30 text-sm leading-relaxed"
                  >
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 block mb-0.5">
                      {card.deck}
                    </span>
                    {card.front}
                  </div>
                ))}
                {review.dueCards.length > 5 && (
                  <p className="text-xs text-muted-foreground text-center pt-1">
                    +{review.dueCards.length - 5} more
                  </p>
                )}
              </div>
            )}

            {review.dueCards.length > 0 && (
              <Link
                href="/dashboard/flashcards/review"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors mt-3"
              >
                Start review
                <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>

          {/* Morning habits */}
          <div className="rounded-xl border border-border/50 bg-card/50 p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-chart-3" />
                <h2 className="font-semibold">Today&apos;s Habits</h2>
              </div>
              <span className="text-xs font-medium text-muted-foreground px-2 py-0.5 rounded-full bg-muted">
                {review.completedHabits}/{review.totalHabits}
              </span>
            </div>

            {review.remainingHabits.length === 0 && review.totalHabits > 0 ? (
              <p className="text-sm text-success text-center py-6">
                ✓ All habits completed today!
              </p>
            ) : review.totalHabits === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                No habits tracked yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {review.remainingHabits.map((habit) => (
                  <li
                    key={habit.slug}
                    className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-muted/30 transition-colors"
                  >
                    <span className="text-lg">{habit.icon}</span>
                    <span className="text-sm">{habit.title}</span>
                  </li>
                ))}
              </ul>
            )}

            {review.remainingHabits.length > 0 && (
              <Link
                href="/dashboard/habits"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors mt-3"
              >
                Log habits
                <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Random note */}
          {review.randomNote && (
            <div className="rounded-xl border border-border/50 bg-card/50 p-5">
              <div className="flex items-center gap-2 mb-4">
                <BookOpen className="w-4 h-4 text-chart-2" />
                <h2 className="font-semibold">Random Note</h2>
              </div>
              <Link
                href={`/dashboard/notes/${review.randomNote.slug}`}
                className="group block"
              >
                <p className="font-medium group-hover:text-primary transition-colors">
                  {review.randomNote.title}
                </p>
                {review.randomNote.snippet && (
                  <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed line-clamp-3">
                    {review.randomNote.snippet}
                  </p>
                )}
                <span className="inline-flex items-center gap-1 text-xs font-medium text-primary group-hover:text-primary/80 transition-colors mt-2">
                  Read note
                  <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            </div>
          )}

          {/* Focus timer */}
          <FocusTimer />
        </div>
      </div>
    </div>
  );
}
