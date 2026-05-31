import { mkdir, readdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { flashcardSchema, type Flashcard } from "./schemas";

function getCardsRoot(): string {
  return process.env.FLASHCARDS_PATH ?? path.join(process.cwd(), "data", "flashcards", "cards");
}

async function ensureDir(): Promise<void> {
  await mkdir(getCardsRoot(), { recursive: true });
}

function cardPath(id: string): string {
  return path.join(getCardsRoot(), `${id}.json`);
}

// ─── CRUD ────────────────────────────────────────────────

export async function createCard(data: {
  front: string;
  back: string;
  deck?: string;
  tags?: string[];
}): Promise<Flashcard> {
  await ensureDir();
  const id = randomUUID();
  const now = new Date().toISOString();

  const card: Flashcard = {
    id,
    deck: data.deck ?? "default",
    front: data.front,
    back: data.back,
    tags: data.tags ?? [],
    created: now,
    updated: now,
    due: now.split("T")[0]!,
    interval: 0,
    ease: 2.5,
    reps: 0,
  };

  // Validate before writing
  flashcardSchema.parse(card);
  await writeFile(cardPath(id), JSON.stringify(card, null, 2), "utf8");
  return card;
}

export async function listCards(deck?: string): Promise<Flashcard[]> {
  await ensureDir();
  const files = await readdir(getCardsRoot());
  const jsonFiles = files.filter((f) => f.endsWith(".json"));

  const cards: Flashcard[] = [];
  for (const file of jsonFiles) {
    try {
      const content = await readFile(path.join(getCardsRoot(), file), "utf8");
      const card = flashcardSchema.parse(JSON.parse(content));
      if (!deck || card.deck === deck) {
        cards.push(card);
      }
    } catch {
      // skip corrupted files
    }
  }

  return cards.sort(
    (a, b) => new Date(b.updated).getTime() - new Date(a.updated).getTime(),
  );
}

export async function readCard(id: string): Promise<Flashcard | null> {
  try {
    const content = await readFile(cardPath(id), "utf8");
    return flashcardSchema.parse(JSON.parse(content));
  } catch {
    return null;
  }
}

export async function updateCard(
  id: string,
  updates: Partial<Flashcard>,
): Promise<Flashcard | null> {
  const existing = await readCard(id);
  if (!existing) return null;

  const card: Flashcard = {
    ...existing,
    ...updates,
    id, // id is immutable
    updated: new Date().toISOString(),
  };

  flashcardSchema.parse(card);
  await writeFile(cardPath(id), JSON.stringify(card, null, 2), "utf8");
  return card;
}

export async function deleteCard(id: string): Promise<boolean> {
  try {
    await unlink(cardPath(id));
    return true;
  } catch {
    return false;
  }
}

export async function getDueCards(): Promise<Flashcard[]> {
  const all = await listCards();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return all.filter((card) => {
    const due = new Date(card.due + "T00:00:00");
    return due <= today;
  });
}

export async function listDecks(): Promise<string[]> {
  const cards = await listCards();
  const deckSet = new Set(cards.map((c) => c.deck));
  return Array.from(deckSet).sort();
}
