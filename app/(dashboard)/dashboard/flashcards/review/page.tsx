import Link from "next/link";
import { ArrowLeft, Brain } from "lucide-react";
import { getDueCards } from "@/lib/flashcards";
import { notFound } from "next/navigation";
import ReviewSession from "@/components/flashcards/review-session";

export default async function ReviewPage() {
  const cards = await getDueCards();

  if (cards.length === 0) {
    notFound();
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

      <div className="flex items-center gap-2">
        <Brain className="w-5 h-5 text-primary" />
        <h1 className="text-2xl font-bold tracking-tight">Review</h1>
      </div>

      <ReviewSession cards={cards} />
    </div>
  );
}
