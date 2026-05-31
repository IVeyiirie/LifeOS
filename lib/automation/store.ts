/**
 * Automation Rule Store
 *
 * Filesystem-first rule store for the Automation Engine.
 * Each rule is stored as a single JSON file under `.automation/rules/<id>.json`.
 * Matches Life OS local-first architecture — no database dependency.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

import type { AutomationRule } from "./types";
import type { CreateRuleInput } from "./schemas";

const RULES_DIR = path.join(process.cwd(), ".automation", "rules");

function ensureDir() {
  if (!existsSync(RULES_DIR)) {
    mkdirSync(RULES_DIR, { recursive: true });
  }
}

function ruleFilePath(id: string): string {
  return path.join(RULES_DIR, `${id}.json`);
}

function nowISO(): string {
  return new Date().toISOString();
}

/**
 * List all stored automation rules, ordered by creation time.
 */
export function listRules(): AutomationRule[] {
  ensureDir();
  const files = readdirSync(RULES_DIR).filter((f) => f.endsWith(".json"));
  const rules: AutomationRule[] = [];

  for (const file of files) {
    try {
      const raw = readFileSync(path.join(RULES_DIR, file), "utf-8");
      const rule = JSON.parse(raw) as AutomationRule;
      rules.push(rule);
    } catch {
      // Skip corrupted files silently
      continue;
    }
  }

  // Sort by createdAt ascending
  rules.sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  return rules;
}

/**
 * Get a single rule by ID.
 */
export function getRule(id: string): AutomationRule | undefined {
  ensureDir();
  const filePath = ruleFilePath(id);
  if (!existsSync(filePath)) return undefined;
  try {
    const raw = readFileSync(filePath, "utf-8");
    return JSON.parse(raw) as AutomationRule;
  } catch {
    return undefined;
  }
}

/**
 * Create a new automation rule.
 * Generates ID and timestamps automatically.
 */
export function createRule(data: CreateRuleInput): AutomationRule {
  ensureDir();
  const now = nowISO();
  const rule: AutomationRule = {
    id: crypto.randomUUID(),
    ...data,
    createdAt: now,
    updatedAt: now,
    lastRunAt: undefined,
    lastRunSuccess: undefined,
    runCount: 0,
  };

  writeFileSync(ruleFilePath(rule.id), JSON.stringify(rule, null, 2), "utf-8");
  return rule;
}

/**
 * Update an existing rule (partial merge).
 */
export function updateRule(
  id: string,
  data: Partial<AutomationRule>,
): AutomationRule {
  const current = getRule(id);
  if (!current) {
    throw new Error(`Automation rule not found: ${id}`);
  }

  const updated: AutomationRule = {
    ...current,
    ...data,
    id, // id is immutable
    createdAt: current.createdAt, // createdAt is immutable
    updatedAt: nowISO(),
  };

  writeFileSync(ruleFilePath(id), JSON.stringify(updated, null, 2), "utf-8");
  return updated;
}

/**
 * Delete a rule by ID.
 * Returns true if deleted, false if not found.
 */
export function deleteRule(id: string): boolean {
  ensureDir();
  const filePath = ruleFilePath(id);
  if (!existsSync(filePath)) return false;
  unlinkSync(filePath);
  return true;
}

/**
 * Get all enabled rules — used by the scheduler to determine
 * which rules should be evaluated.
 */
export function getEnabledRules(): AutomationRule[] {
  return listRules().filter((r) => r.enabled);
}
