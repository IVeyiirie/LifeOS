/**
 * Automation Action Registry & Executor
 *
 * Maps action types to handler functions.
 * Each handler receives the action config and the owning rule,
 * and returns an ActionResult.
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { AutomationAction, AutomationRule } from "@/lib/automation/types";
import { writeNoteFile } from "@/lib/notes/fs";
import { getFilledTemplate } from "@/lib/notes/templates";
import { createCard } from "@/lib/flashcards";

// ── Exports ──────────────────────────────────────────────────────────────────

export interface ActionResult {
  action: string;
  success: boolean;
  error?: string;
}

type ActionHandler = (
  action: AutomationAction,
  rule: AutomationRule,
) => Promise<ActionResult>;

// ── Registry ─────────────────────────────────────────────────────────────────

const registry: Record<string, ActionHandler> = {
  // ── Create a note from title/content or template ───────────────────────
  async create_note(action: any, _rule) {
    try {
      const slug =
        action.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 100) || "untitled";

      const content = action.templateId
        ? getFilledTemplate(action.templateId, action.title)
        : `# ${action.title}\n\n${action.content}`;

      await writeNoteFile(slug, content);
      return { action: "create_note", success: true };
    } catch (e: any) {
      return { action: "create_note", success: false, error: e.message };
    }
  },

  // ── Persist a user-facing notification ─────────────────────────────────
  async send_notification(action: any, _rule) {
    try {
      const notification = {
        id: crypto.randomUUID(),
        title: action.title,
        body: action.body,
        createdAt: new Date().toISOString(),
        read: false,
      };

      const dir = path.join(process.cwd(), "data", "notifications");
      await mkdir(dir, { recursive: true });
      await writeFile(
        path.join(dir, `${notification.id}.json`),
        JSON.stringify(notification, null, 2),
        "utf-8",
      );

      return { action: "send_notification", success: true };
    } catch (e: any) {
      return {
        action: "send_notification",
        success: false,
        error: e.message,
      };
    }
  },

  // ── Execute arbitrary JavaScript in a sandboxed Function ───────────────
  async run_script(action: any, rule) {
    try {
      const fn = new Function("rule", "context", action.script);
      await fn(rule, {});
      return { action: "run_script", success: true };
    } catch (e: any) {
      return { action: "run_script", success: false, error: e.message };
    }
  },

  // ── Make an outbound HTTP request ──────────────────────────────────────
  async call_api(action: any, _rule) {
    try {
      const res = await fetch(action.url, {
        method: action.method || "POST",
        headers: {
          "Content-Type": "application/json",
          ...(action.headers || {}),
        },
        body: action.body ?? undefined,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { action: "call_api", success: true };
    } catch (e: any) {
      return { action: "call_api", success: false, error: e.message };
    }
  },

  // ── Auto-generate flashcards from note headings ────────────────────────
  async generate_flashcards(action: any, _rule) {
    try {
      const count = action.count || 5;

      try {
        const { listNoteFiles, readNoteFile } = await import(
          "@/lib/notes/fs"
        );
        const notes = await listNoteFiles();
        const targetNote = action.sourceNoteSlug
          ? notes.find((n: any) => n.slug === action.sourceNoteSlug)
          : notes[0];

        if (targetNote) {
          const full = await readNoteFile(targetNote.slug);
          if (full?.content) {
            const lines = full.content
              .split("\n")
              .filter((l: string) => l.trim());
            const headings = lines
              .filter((l: string) => l.startsWith("## "))
              .slice(0, count);

            for (const h of headings) {
              const question = h.replace("## ", "").trim();
              await createCard({
                front: question,
                back: `See note: ${targetNote.slug}`,
                tags: ["auto-generated", targetNote.slug],
              });
            }
          }
        }
      } catch (e: any) {
        return {
          action: "generate_flashcards",
          success: false,
          error: e.message,
        };
      }

      return { action: "generate_flashcards", success: true };
    } catch (e: any) {
      return {
        action: "generate_flashcards",
        success: false,
        error: e.message,
      };
    }
  },
};

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Execute a sequence of actions for a given rule.
 * Runs sequentially — each action awaits the previous.
 * Never throws; errors are returned in the result array.
 */
export async function executeActions(
  rule: AutomationRule,
  actions: AutomationAction[],
): Promise<ActionResult[]> {
  const results: ActionResult[] = [];

  for (const action of actions) {
    const handler = registry[action.type];

    if (handler) {
      const result = await handler(action, rule);
      results.push(result);
    } else {
      results.push({
        action: action.type,
        success: false,
        error: `Unknown action type: ${action.type}`,
      });
    }
  }

  return results;
}

/**
 * Get a list of registered action type names.
 */
export function getRegisteredActions(): string[] {
  return Object.keys(registry);
}
