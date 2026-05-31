import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { appEventSchema, type AppEvent } from "./types";

// ── Helpers ──────────────────────────────────────────────────────────────────

function getEventsRoot(): string {
  return process.env.EVENTS_PATH ?? path.join(process.cwd(), ".events");
}

function dailyFileName(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}.jsonl`;
}

function dailyFilePath(root: string): string {
  return path.join(root, dailyFileName());
}

async function ensureEventsDir(): Promise<string> {
  const root = getEventsRoot();
  await mkdir(root, { recursive: true });
  return root;
}

// ── Journal API ──────────────────────────────────────────────────────────────

/**
 * Append an event to the daily journal file (JSONL format).
 * Creates the `.events/` directory and daily file if needed.
 */
export async function append(event: AppEvent): Promise<void> {
  const root = await ensureEventsDir();
  const filePath = dailyFilePath(root);
  const line = JSON.stringify(event) + "\n";
  await writeFile(filePath, line, { encoding: "utf8", flag: "a" });
}

/**
 * Read events from the last N daily journal files.
 * Parses and validates each line against the AppEvent schema.
 * Skips malformed lines gracefully.
 */
export async function readRecent(days: number = 7): Promise<AppEvent[]> {
  const root = getEventsRoot();
  const events: AppEvent[] = [];
  const now = new Date();

  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const fileName = `${yyyy}-${mm}-${dd}.jsonl`;
    const filePath = path.join(root, fileName);

    let content: string;
    try {
      content = await readFile(filePath, "utf8");
    } catch {
      // File doesn't exist — skip
      continue;
    }

    const lines = content.split("\n").filter(Boolean);
    for (const line of lines) {
      try {
        const parsed = JSON.parse(line);
        const result = appEventSchema.safeParse(parsed);
        if (result.success) {
          events.push(result.data);
        }
      } catch {
        // Malformed line — skip
      }
    }
  }

  return events;
}
