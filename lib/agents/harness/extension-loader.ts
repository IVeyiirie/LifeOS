import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { LoadedExtension } from "./extension-types";
import {
  jsonExtensionToModule,
  type JsonExtensionDefinition,
} from "./extension-handlers";
import {
  loadTsExtensionMetadata,
  tsExtensionToModule,
} from "./extension-loader-subprocess";
import { HARNESS_EXTENSIONS_DIR } from "./paths";

const extensionMtimes = new Map<string, number>();
let loadedExtensions: LoadedExtension[] = [];

export function getLoadedExtensions(): LoadedExtension[] {
  return loadedExtensions;
}

export function invalidateExtensionCache(): void {
  extensionMtimes.clear();
  loadedExtensions = [];
}

export async function listExtensionFiles(): Promise<
  { filename: string; updatedAt: string; size: number }[]
> {
  await mkdir(HARNESS_EXTENSIONS_DIR, { recursive: true });
  const files = await readdir(HARNESS_EXTENSIONS_DIR);
  const out: { filename: string; updatedAt: string; size: number }[] = [];

  for (const file of files.filter((f) => f.endsWith(".ts") || f.endsWith(".json"))) {
    const full = path.join(HARNESS_EXTENSIONS_DIR, file);
    const s = await stat(full);
    out.push({
      filename: file,
      updatedAt: s.mtime.toISOString(),
      size: s.size,
    });
  }

  return out.sort((a, b) => a.filename.localeCompare(b.filename));
}

export async function readExtensionFile(filename: string): Promise<string | null> {
  const base = path.basename(filename);
  if (!base.endsWith(".ts") && !base.endsWith(".json")) return null;
  const full = path.join(HARNESS_EXTENSIONS_DIR, base);
  try {
    return await readFile(full, "utf8");
  } catch {
    return null;
  }
}

export async function writeExtensionFile(
  filename: string,
  content: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const base = path.basename(filename);
  if ((!base.endsWith(".ts") && !base.endsWith(".json")) || base.includes("..")) {
    return { ok: false, error: "Invalid filename — use .ts or .json in extensions folder" };
  }

  await mkdir(HARNESS_EXTENSIONS_DIR, { recursive: true });
  const full = path.join(HARNESS_EXTENSIONS_DIR, base);
  await writeFile(full, content, "utf8");
  invalidateExtensionCache();
  return { ok: true };
}

async function loadJsonExtension(
  fullPath: string,
  file: string,
): Promise<LoadedExtension | null> {
  const raw = await readFile(fullPath, "utf8");
  const def = JSON.parse(raw) as JsonExtensionDefinition;
  const mod = jsonExtensionToModule(def, file);
  return {
    id: mod.id,
    description: mod.description,
    readTools: mod.readTools,
    filename: file,
    loadedAt: Date.now(),
  };
}

async function loadTsExtension(
  fullPath: string,
  file: string,
): Promise<LoadedExtension | null> {
  const meta = await loadTsExtensionMetadata(fullPath);
  if (!meta) return null;
  const mod = tsExtensionToModule(meta, fullPath);
  return {
    ...mod,
    filename: file,
    loadedAt: Date.now(),
  };
}

export async function loadDevExtensions(): Promise<LoadedExtension[]> {
  if (process.env.NODE_ENV !== "development") {
    loadedExtensions = [];
    return [];
  }

  await mkdir(HARNESS_EXTENSIONS_DIR, { recursive: true });
  const files = await readdir(HARNESS_EXTENSIONS_DIR);
  const extFiles = files.filter(
    (f) =>
      (f.endsWith(".ts") && !f.endsWith(".d.ts")) || f.endsWith(".json"),
  );

  let needsReload = loadedExtensions.length === 0;
  for (const file of extFiles) {
    const full = path.join(HARNESS_EXTENSIONS_DIR, file);
    const s = await stat(full);
    const prev = extensionMtimes.get(file);
    if (prev !== s.mtimeMs) {
      needsReload = true;
      break;
    }
  }

  if (!needsReload && loadedExtensions.length > 0) {
    return loadedExtensions;
  }

  const next: LoadedExtension[] = [];

  for (const file of extFiles) {
    const full = path.join(HARNESS_EXTENSIONS_DIR, file);
    try {
      const s = await stat(full);
      extensionMtimes.set(file, s.mtimeMs);
      const ext =
        file.endsWith(".json")
          ? await loadJsonExtension(full, file)
          : await loadTsExtension(full, file);
      if (ext) next.push(ext);
    } catch (error) {
      console.warn(`Harness extension load failed (${file}):`, error);
    }
  }

  loadedExtensions = next;
  return loadedExtensions;
}

export function findExtensionReadTool(
  name: string,
): ((args: Record<string, unknown>) => Promise<unknown>) | null {
  for (const ext of loadedExtensions) {
    const tool = ext.readTools?.find((t) => t.name === name);
    if (tool) return tool.handler;
  }
  return null;
}
