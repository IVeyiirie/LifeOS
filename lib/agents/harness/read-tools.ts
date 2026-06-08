import { findExtensionReadTool, loadDevExtensions } from "./extension-loader";
import { loadHarnessConfig } from "./config";
import { runBuiltinReadTool } from "./builtin-read-tools";

export type HarnessReadToolName = string;

export type HarnessReadToolCall = {
  name: HarnessReadToolName;
  args: Record<string, unknown>;
};

export type HarnessReadToolResult = {
  name: HarnessReadToolName;
  ok: boolean;
  data?: unknown;
  error?: string;
};

async function ensureExtensionsLoaded(): Promise<void> {
  const config = await loadHarnessConfig();
  if (process.env.NODE_ENV === "development" && config.devExtensionsEnabled) {
    await loadDevExtensions();
  }
}

export async function executeReadTool(
  call: HarnessReadToolCall,
): Promise<HarnessReadToolResult> {
  const config = await loadHarnessConfig();
  if (!config.enabledReadTools.includes(call.name)) {
    return { name: call.name, ok: false, error: "tool disabled in harness config" };
  }

  await ensureExtensionsLoaded();

  const extensionHandler = findExtensionReadTool(call.name);
  if (extensionHandler) {
    try {
      const data = await extensionHandler(call.args);
      return { name: call.name, ok: true, data };
    } catch (error) {
      return {
        name: call.name,
        ok: false,
        error: error instanceof Error ? error.message : "extension tool failed",
      };
    }
  }

  const result = await runBuiltinReadTool(call.name, call.args);
  return { name: call.name, ...result };
}

export async function executeReadTools(
  calls: HarnessReadToolCall[],
): Promise<HarnessReadToolResult[]> {
  const limited = calls.slice(0, 3);
  return Promise.all(limited.map(executeReadTool));
}
