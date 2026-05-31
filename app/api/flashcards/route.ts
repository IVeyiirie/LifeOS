import { NextRequest, NextResponse } from "next/server";
import { listCards, createCard, createFlashcardSchema } from "@/lib/flashcards";
import { upsertFlashcard } from "@/lib/db/postgres/flashcards";

export async function GET(request: NextRequest) {
  const deck = request.nextUrl.searchParams.get("deck") ?? undefined;
  try {
    const cards = await listCards(deck);
    return NextResponse.json({ cards });
  } catch (error) {
    console.error("List flashcards error:", error);
    return NextResponse.json(
      { error: "Failed to list flashcards" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createFlashcardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid card data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const card = await createCard(parsed.data);
    // Best-effort Postgres sync
    const pgSync = await upsertFlashcard(card);
    return NextResponse.json(
      { card, sync: { fs: true, pg: pgSync.ok } },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create flashcard error:", error);
    return NextResponse.json(
      { error: "Failed to create flashcard" },
      { status: 500 },
    );
  }
}
