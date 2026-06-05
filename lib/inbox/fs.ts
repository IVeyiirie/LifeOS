import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import type { InboxItem } from "./schemas";

const INBOX_DIR = path.join(process.cwd(), "data", "inbox");

function ensureDir() {
  if (!existsSync(INBOX_DIR)) {
    mkdirSync(INBOX_DIR, { recursive: true });
  }
}

export function listInboxItems(status?: InboxItem["status"]): InboxItem[] {
  ensureDir();
  const items: InboxItem[] = [];
  for (const file of readdirSync(INBOX_DIR).filter((f) => f.endsWith(".json"))) {
    try {
      const item = JSON.parse(readFileSync(path.join(INBOX_DIR, file), "utf-8")) as InboxItem;
      if (!status || item.status === status) items.push(item);
    } catch {
      continue;
    }
  }
  return items.sort(
    (a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime(),
  );
}

export function readInboxItem(id: string): InboxItem | null {
  ensureDir();
  const filePath = path.join(INBOX_DIR, `${id}.json`);
  if (!existsSync(filePath)) return null;
  try {
    return JSON.parse(readFileSync(filePath, "utf-8")) as InboxItem;
  } catch {
    return null;
  }
}

export function createInboxItem(text: string): InboxItem {
  ensureDir();
  const item: InboxItem = {
    id: randomUUID(),
    text: text.trim(),
    capturedAt: new Date().toISOString(),
    status: "pending",
  };
  writeFileSync(path.join(INBOX_DIR, `${item.id}.json`), JSON.stringify(item, null, 2), "utf-8");
  return item;
}

export function updateInboxItem(id: string, patch: Partial<InboxItem>): InboxItem | null {
  const existing = readInboxItem(id);
  if (!existing) return null;
  const updated = { ...existing, ...patch, id: existing.id };
  writeFileSync(path.join(INBOX_DIR, `${id}.json`), JSON.stringify(updated, null, 2), "utf-8");
  return updated;
}

export function deleteInboxItem(id: string): boolean {
  ensureDir();
  const filePath = path.join(INBOX_DIR, `${id}.json`);
  if (!existsSync(filePath)) return false;
  unlinkSync(filePath);
  return true;
}

export function getPendingInboxCount(): number {
  return listInboxItems("pending").length;
}
