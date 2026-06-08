import { mkdir, readFile, writeFile } from "node:fs/promises";
import { HARNESS_CONFIG_PATH, HARNESS_DATA_DIR } from "./paths";
import {
  BUILTIN_READ_TOOL_NAMES,
  BUILTIN_WRITE_ACTION_TYPES,
} from "./registry-builtin";

export type HarnessConfig = {
  enabledReadTools: string[];
  enabledWriteActions: string[];
  /** Dev-only: load TypeScript extensions from data/harness/extensions */
  devExtensionsEnabled: boolean;
};

function mergeWithDefaults(saved: string[], defaults: readonly string[]): string[] {
  const merged = [...saved];
  for (const item of defaults) {
    if (!merged.includes(item)) merged.push(item);
  }
  return merged;
}

const DEFAULT_CONFIG: HarnessConfig = {
  enabledReadTools: [...BUILTIN_READ_TOOL_NAMES],
  enabledWriteActions: [...BUILTIN_WRITE_ACTION_TYPES],
  devExtensionsEnabled: true,
};

let cachedConfig: HarnessConfig | null = null;

export async function loadHarnessConfig(): Promise<HarnessConfig> {
  if (cachedConfig) return cachedConfig;

  try {
    const raw = await readFile(HARNESS_CONFIG_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<HarnessConfig>;
    cachedConfig = {
      enabledReadTools: mergeWithDefaults(
        parsed.enabledReadTools ?? DEFAULT_CONFIG.enabledReadTools,
        BUILTIN_READ_TOOL_NAMES,
      ),
      enabledWriteActions: mergeWithDefaults(
        parsed.enabledWriteActions ?? DEFAULT_CONFIG.enabledWriteActions,
        BUILTIN_WRITE_ACTION_TYPES,
      ),
      devExtensionsEnabled:
        parsed.devExtensionsEnabled ?? DEFAULT_CONFIG.devExtensionsEnabled,
    };
  } catch {
    cachedConfig = { ...DEFAULT_CONFIG };
    await saveHarnessConfig(cachedConfig);
  }

  return cachedConfig;
}

export async function saveHarnessConfig(config: HarnessConfig): Promise<void> {
  await mkdir(HARNESS_DATA_DIR, { recursive: true });
  await writeFile(HARNESS_CONFIG_PATH, JSON.stringify(config, null, 2), "utf8");
  cachedConfig = config;
}

export function invalidateHarnessConfigCache(): void {
  cachedConfig = null;
}
