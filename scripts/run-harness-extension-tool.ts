/**
 * CLI: npx tsx scripts/run-harness-extension-tool.ts <extPath> <toolName> <argsJson>
 */
async function main() {
  const [extPath, toolName, argsJson] = process.argv.slice(2);
  if (!extPath || !toolName) {
    console.error("Usage: run-harness-extension-tool.ts <path> <toolName> <argsJson>");
    process.exit(1);
  }

  const args = argsJson ? (JSON.parse(argsJson) as Record<string, unknown>) : {};

  const mod = (await import(extPath)) as {
    default?: {
      readTools?: {
        name: string;
        handler: (a: Record<string, unknown>) => Promise<unknown>;
      }[];
    };
    readTools?: {
      name: string;
      handler: (a: Record<string, unknown>) => Promise<unknown>;
    }[];
  };

  const ext = mod.default ?? mod;
  const tool = ext.readTools?.find((t) => t.name === toolName);
  if (!tool) {
    console.error(`Tool not found: ${toolName}`);
    process.exit(1);
  }

  const result = await tool.handler(args);
  console.log(JSON.stringify(result));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
