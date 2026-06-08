/**
 * CLI: npx tsx scripts/load-harness-extension.ts <absolute-path-to-extension.ts>
 * Prints JSON metadata (no handlers) to stdout.
 */
async function main() {
  const extPath = process.argv[2];
  if (!extPath) {
    console.error("Usage: load-harness-extension.ts <path>");
    process.exit(1);
  }

  const mod = (await import(extPath)) as {
    default?: {
      id: string;
      description?: string;
      readTools?: { name: string; description: string }[];
    };
    id?: string;
    description?: string;
    readTools?: { name: string; description: string }[];
  };

  const ext = mod.default ?? mod;
  if (!ext?.id) {
    process.exit(1);
  }

  console.log(
    JSON.stringify({
      id: ext.id,
      description: ext.description,
      readTools: (ext.readTools ?? []).map((t) => ({
        name: t.name,
        description: t.description,
      })),
    }),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
