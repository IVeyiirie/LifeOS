import { NextResponse } from "next/server";
import {
  getHarnessToolCatalog,
  refreshHarnessRegistry,
} from "@/lib/agents/harness/registry";
import {
  loadHarnessConfig,
  saveHarnessConfig,
  type HarnessConfig,
} from "@/lib/agents/harness/config";
import { listExtensionFiles, readExtensionFile } from "@/lib/agents/harness/extension-loader";
import { listSkills } from "@/lib/agents/harness/skills";
import { listInstalledPackages } from "@/lib/agents/harness/packages";
import { z } from "zod";

export async function GET() {
  const [catalog, config, extensions, skills, packages] = await Promise.all([
    getHarnessToolCatalog(),
    loadHarnessConfig(),
    listExtensionFiles(),
    listSkills(),
    listInstalledPackages(),
  ]);

  return NextResponse.json({
    catalog,
    config,
    extensions,
    skills,
    packages,
    devMode: process.env.NODE_ENV === "development",
  });
}

const configSchema = z.object({
  enabledReadTools: z.array(z.string()),
  enabledWriteActions: z.array(z.string()),
  devExtensionsEnabled: z.boolean(),
});

export async function PUT(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = configSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid config", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  await saveHarnessConfig(parsed.data as HarnessConfig);
  const catalog = await getHarnessToolCatalog();
  return NextResponse.json({ config: parsed.data, catalog });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { action?: string };
  if (body.action === "reload") {
    const catalog = await refreshHarnessRegistry();
    return NextResponse.json({ catalog, reloaded: true });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
