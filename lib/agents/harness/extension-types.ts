import type { HarnessReadToolResult } from "./read-tools";

export type HarnessExtensionReadTool = {
  name: string;
  description: string;
  handler: (args: Record<string, unknown>) => Promise<unknown>;
};

export type HarnessExtensionModule = {
  id: string;
  description?: string;
  readTools?: HarnessExtensionReadTool[];
};

export type LoadedExtension = HarnessExtensionModule & {
  filename: string;
  loadedAt: number;
};

export type ExtensionToolResult = HarnessReadToolResult;
