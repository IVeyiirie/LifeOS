/**
 * Load/run TS harness extensions in a subprocess so tsx never enters the Next.js bundle.
 */
import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import type { HarnessExtensionModule } from "./extension-types";

const execFileAsync = promisify(execFile);

const LOAD_SCRIPT = path.join(
  /* turbopackIgnore: true */ process.cwd(),
  "scripts",
  "load-harness-extension.ts",
);
const RUN_SCRIPT = path.join(
  /* turbopackIgnore: true */ process.cwd(),
  "scripts",
  "run-harness-extension-tool.ts",
);

async function runTsxScript(
  script: string,
  args: string[],
): Promise<string> {
  const { stdout } = await execFileAsync(
    "npx",
    ["tsx", script, ...args],
    {
      cwd: process.cwd(),
      env: process.env,
      maxBuffer: 10 * 1024 * 1024,
      timeout: 30_000,
    },
  );
  return stdout.trim();
}

export async function loadTsExtensionMetadata(
  fullPath: string,
): Promise<{ id: string; description?: string; readTools: { name: string; description: string }[] } | null> {
  try {
    const stdout = await runTsxScript(LOAD_SCRIPT, [fullPath]);
    if (!stdout) return null;
    return JSON.parse(stdout) as {
      id: string;
      description?: string;
      readTools: { name: string; description: string }[];
    };
  } catch (error) {
    console.warn("TS extension metadata load failed:", error);
    return null;
  }
}

export function tsExtensionToModule(
  meta: { id: string; description?: string; readTools: { name: string; description: string }[] },
  fullPath: string,
): HarnessExtensionModule {
  return {
    id: meta.id,
    description: meta.description,
    readTools: meta.readTools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      handler: async (args) => {
        const stdout = await runTsxScript(RUN_SCRIPT, [
          fullPath,
          tool.name,
          JSON.stringify(args),
        ]);
        return JSON.parse(stdout) as unknown;
      },
    })),
  };
}
