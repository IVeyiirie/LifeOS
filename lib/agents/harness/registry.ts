import { loadHarnessConfig, invalidateHarnessConfigCache } from "./config";
import {
  loadDevExtensions,
  invalidateExtensionCache,
  getLoadedExtensions,
} from "./extension-loader";
import {
  READ_TOOL_DOCS,
  WRITE_ACTION_DOCS,
  BUILTIN_READ_TOOL_NAMES,
  BUILTIN_WRITE_ACTION_TYPES,
} from "./registry-builtin";

export type HarnessToolCatalog = {
  readTools: {
    name: string;
    description: string;
    args: string;
    source: "builtin" | "extension";
    enabled: boolean;
  }[];
  writeActions: {
    type: string;
    schema: string;
    enabled: boolean;
  }[];
  extensions: { id: string; filename: string; toolCount: number }[];
  devMode: boolean;
  extensionsEnabled: boolean;
};

export async function refreshHarnessRegistry(): Promise<HarnessToolCatalog> {
  invalidateHarnessConfigCache();
  invalidateExtensionCache();
  return getHarnessToolCatalog();
}

export async function getHarnessToolCatalog(): Promise<HarnessToolCatalog> {
  const config = await loadHarnessConfig();
  const devMode = process.env.NODE_ENV === "development";
  const extensions =
    devMode && config.devExtensionsEnabled
      ? await loadDevExtensions()
      : [];

  const extensionTools = extensions.flatMap((ext) =>
    (ext.readTools ?? []).map((t) => ({
      name: t.name,
      description: t.description,
      args: "see extension",
      source: "extension" as const,
      enabled: config.enabledReadTools.includes(t.name),
    })),
  );

  const builtinTools = BUILTIN_READ_TOOL_NAMES.map((name) => ({
    name,
    description: READ_TOOL_DOCS[name]?.description ?? name,
    args: READ_TOOL_DOCS[name]?.args ?? "{}",
    source: "builtin" as const,
    enabled: config.enabledReadTools.includes(name),
  }));

  return {
    readTools: [...builtinTools, ...extensionTools],
    writeActions: BUILTIN_WRITE_ACTION_TYPES.map((type) => ({
      type,
      schema: WRITE_ACTION_DOCS[type] ?? type,
      enabled: config.enabledWriteActions.includes(type),
    })),
    extensions: getLoadedExtensions().map((e) => ({
      id: e.id,
      filename: e.filename,
      toolCount: e.readTools?.length ?? 0,
    })),
    devMode,
    extensionsEnabled: config.devExtensionsEnabled,
  };
}

export async function isReadToolEnabled(name: string): Promise<boolean> {
  const config = await loadHarnessConfig();
  return config.enabledReadTools.includes(name);
}

export async function isWriteActionEnabled(type: string): Promise<boolean> {
  const config = await loadHarnessConfig();
  return config.enabledWriteActions.includes(type);
}

export function buildReadToolsPromptSection(catalog: HarnessToolCatalog): string {
  const enabled = catalog.readTools.filter((t) => t.enabled);
  const lines = enabled.map(
    (t) => `- ${t.name}: ${t.description}. Args: ${t.args}`,
  );
  return lines.join("\n");
}

export function buildWriteActionsPromptSection(
  catalog: HarnessToolCatalog,
): string {
  const enabled = catalog.writeActions.filter((a) => a.enabled);
  return enabled.map((a) => `- ${a.type}: ${a.schema}`).join("\n");
}

export function buildSkillsPromptSection(
  skills: { id: string; name: string; description: string }[],
): string {
  if (skills.length === 0) return "No skills installed.";
  return skills
    .map((s) => `- ${s.id}: ${s.name} — ${s.description}`)
    .join("\n");
}
