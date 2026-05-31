import { NextRequest, NextResponse } from "next/server";
import { readCard, updateCard, deleteCard, sm2 } from "@/lib/flashcards";
import {
  upsertFlashcard,
  deleteFlashcardFromPostgres,
  recordReview,
} from "@/lib/db/postgres/flashcards";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const card = await readCard(id);
  if (!card) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }
  return NextResponse.json({ card });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await request.json();

  // If quality is provided, run SM-2 scheduling
  if (body.quality !== undefined) {
    const existing = await readCard(id);
    if (!existing) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    const quality = Math.max(0, Math.min(5, Number(body.quality)));
    const result = sm2(quality, existing.interval, existing.ease, existing.reps);

    const updated = await updateCard(id, {
      interval: result.interval,
      ease: result.ease,
      reps: result.reps,
      due: result.due,
    });

    if (!updated) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    // Best-effort Postgres sync
    const upsertSync = await upsertFlashcard(updated);
    const reviewSync = await recordReview({ cardId: id, quality });

    return NextResponse.json({
      card: updated,
      result,
      sync: { fs: true, pg: upsertSync.ok && reviewSync.ok },
    });
  }

  // Generic update without quality
  const card = await updateCard(id, body);
  if (!card) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }
  // Best-effort Postgres sync
  const pgSync = await upsertFlashcard(card);
  return NextResponse.json({ card, sync: { fs: true, pg: pgSync.ok } });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const ok = await deleteCard(id);
  if (!ok) {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }
  // Best-effort Postgres sync
  const pgSync = await deleteFlashcardFromPostgres(id);
  return NextResponse.json({
    success: true,
    sync: { fs: true, pg: pgSync.ok },
  });
}
