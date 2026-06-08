/** Built-in handlers referenced by JSON extensions (handler: "ping"). */
export const BUILTIN_EXTENSION_HANDLERS: Record<
  string,
  (args: Record<string, unknown>) => Promise<unknown>
> = {
  ping: async (args) => ({
    pong: true,
    echo: args.message ?? "hello",
    at: new Date().toISOString(),
  }),
};

export type JsonExtensionDefinition = {
  id: string;
  description?: string;
  readTools?: {
    name: string;
    description: string;
    /** Built-in handler key, e.g. "ping" */
    handler: string;
  }[];
};

export function jsonExtensionToModule(
  def: JsonExtensionDefinition,
  filename: string,
): import("./extension-types").HarnessExtensionModule & { filename: string } {
  return {
    id: def.id,
    description: def.description,
    filename,
    readTools: (def.readTools ?? []).map((tool) => {
      const builtin = BUILTIN_EXTENSION_HANDLERS[tool.handler];
      if (!builtin) {
        throw new Error(`Unknown extension handler "${tool.handler}" in ${filename}`);
      }
      return {
        name: tool.name,
        description: tool.description,
        handler: builtin,
      };
    }),
  };
}
