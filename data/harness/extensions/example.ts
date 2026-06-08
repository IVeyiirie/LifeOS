import type { HarnessExtensionModule } from "../../../lib/agents/harness/extension-types";

/** Example dev extension — hot-reloads from data/harness/extensions/ */
const extension: HarnessExtensionModule = {
  id: "example",
  description: "Sample read tool showing the extension API",
  readTools: [
    {
      name: "harness_ping",
      description: "Health check for custom harness extensions",
      handler: async (args) => ({
        pong: true,
        echo: args.message ?? "hello",
        at: new Date().toISOString(),
      }),
    },
  ],
};

export default extension;
