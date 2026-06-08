/**
 * Settings Store
 *
 * Runtime-persistent settings stored in a JSON file.
 * Falls back to environment variables for sensitive defaults.
 * Settings are NOT committed to git -- stored under .rpiv/settings/
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import type { AgentPersonaId } from "@/lib/agents/harness/personas";
import type { ContextBudgetPreset } from "@/lib/agents/harness/context-budget";

export interface AppSettings {
  deepseekApiKey: string;
  learningMode: boolean;
  theme: "dark" | "light" | "system";
  activeThemeId: string;
  displayName: string;
  digestEnabled: boolean;
  briefWebTopics: string;
  autoSync: boolean;
  agentPersona: AgentPersonaId;
  agentCustomInstructions: string;
  /** Harness context token budget preset */
  agentContextBudget: ContextBudgetPreset;
}

const SETTINGS_DIR = path.join(process.cwd(), ".rpiv", "settings");
const SETTINGS_FILE = path.join(SETTINGS_DIR, "app.json");

const DEFAULT_SETTINGS: AppSettings = {
  deepseekApiKey: "",
  learningMode: false,
  theme: "dark",
  activeThemeId: "dark-neutral",
  displayName: "You",
  digestEnabled: true,
  briefWebTopics: "",
  autoSync: true,
  agentPersona: "default",
  agentCustomInstructions: "",
  agentContextBudget: "balanced",
};

function ensureDir() {
  if (!existsSync(SETTINGS_DIR)) {
    mkdirSync(SETTINGS_DIR, { recursive: true });
  }
}

/**
 * Read settings from file, merged with defaults + env vars.
 */
export function readSettings(): AppSettings {
  try {
    ensureDir();
    if (!existsSync(SETTINGS_FILE)) return { ...DEFAULT_SETTINGS };
    const raw = readFileSync(SETTINGS_FILE, "utf-8");
    const saved = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      activeThemeId: saved.activeThemeId ?? DEFAULT_SETTINGS.activeThemeId,
      displayName: saved.displayName ?? DEFAULT_SETTINGS.displayName,
      deepseekApiKey: saved.deepseekApiKey || process.env.DEEPSEEK_API_KEY || "",
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/**
 * Write settings to file (partial update).
 */
export function writeSettings(update: Partial<AppSettings>): AppSettings {
  ensureDir();
  const current = readSettings();
  const merged = { ...current, ...update };
  writeFileSync(SETTINGS_FILE, JSON.stringify(merged, null, 2), "utf-8");
  return merged;
}
