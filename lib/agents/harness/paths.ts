import path from "node:path";

const ROOT = process.cwd();

export const HARNESS_DATA_DIR = path.join(ROOT, "data", "harness");
export const HARNESS_EXTENSIONS_DIR = path.join(HARNESS_DATA_DIR, "extensions");
export const HARNESS_CONFIG_PATH = path.join(HARNESS_DATA_DIR, "config.json");
export const HARNESS_JOBS_PATH = path.join(HARNESS_DATA_DIR, "jobs.json");
/** Agent-readable scratchpad — Hindsight is primary; this is filesystem fallback. */
export const HARNESS_MEMORY_PATH = path.join(HARNESS_DATA_DIR, "MEMORY.md");
export const HARNESS_CORE_DIR = path.join(ROOT, "lib", "agents", "harness");
export const SKILLS_DIR = path.join(ROOT, ".agents", "skills");

/** Paths the agent may read via read_harness_file (relative to repo root). */
export function isReadableHarnessPath(relativePath: string): boolean {
  const normalized = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, "");
  const abs = path.join(ROOT, normalized);
  const allowedRoots = [
    path.join(ROOT, "lib", "agents", "harness"),
    HARNESS_DATA_DIR,
    SKILLS_DIR,
  ];
  return allowedRoots.some(
    (root) => abs === root || abs.startsWith(root + path.sep),
  );
}

export function resolveReadableHarnessPath(relativePath: string): string | null {
  const normalized = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, "");
  const abs = path.join(ROOT, normalized);
  if (!isReadableHarnessPath(normalized)) return null;
  return abs;
}

export function resolveExtensionWritePath(filename: string): string | null {
  const base = path.basename(filename);
  if (!base.endsWith(".ts") || base.includes("..")) return null;
  return path.join(HARNESS_EXTENSIONS_DIR, base);
}
