import { NextRequest, NextResponse } from "next/server";
import { readCard, updateCard, deleteCard } from "@/lib/flashcards";
import {
  upsertFlashcard,
  deleteFlashcardFromPostgres,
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
