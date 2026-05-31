import { NextRequest, NextResponse } from "next/server";
import {
  getDueCards,
  readCard,
  updateCard,
  sm2,
  reviewFlashcardSchema,
} from "@/lib/flashcards";
import { upsertFlashcard, recordReview } from "@/lib/db/postgres/flashcards";

export async function GET() {
  try {
    const cards = await getDueCards();
    return NextResponse.json({ cards });
  } catch (error) {
    console.error("Get due cards error:", error);
    return NextResponse.json(
      { error: "Failed to get due cards" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, quality: rawQuality } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Card ID is required" },
        { status: 400 },
      );
    }

    const qualityParsed = reviewFlashcardSchema.safeParse({ quality: rawQuality });
    if (!qualityParsed.success) {
      return NextResponse.json(
        { error: "Invalid quality", details: qualityParsed.error.flatten() },
        { status: 400 },
      );
    }

    const card = await readCard(id);
    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    const quality = qualityParsed.data.quality;
    const result = sm2(quality, card.interval, card.ease, card.reps);

    const updated = await updateCard(id, {
      interval: result.interval,
      ease: result.ease,
      reps: result.reps,
      due: result.due,
    });

    // Best-effort Postgres sync
    const upsertSync = updated ? await upsertFlashcard(updated) : { ok: false };
    const reviewSync = await recordReview({ cardId: id, quality });

    return NextResponse.json({
      card: updated,
      result,
      sync: { fs: true, pg: upsertSync.ok && reviewSync.ok },
    });
  } catch (error) {
    console.error("Review error:", error);
    return NextResponse.json(
      { error: "Failed to submit review" },
      { status: 500 },
    );
  }
}
