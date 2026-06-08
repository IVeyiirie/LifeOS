import { NextResponse } from "next/server";
import { z } from "zod";
import {
  installPackage,
  listInstalledPackages,
  uninstallPackage,
} from "@/lib/agents/harness/packages";

export async function GET() {
  const packages = await listInstalledPackages();
  return NextResponse.json({ packages });
}

const installSchema = z.object({
  source: z.string().min(1),
  skillId: z.string().optional(),
});

const uninstallSchema = z.object({
  id: z.string().min(1),
});

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const action =
    body && typeof body === "object" && "action" in body
      ? (body as { action?: string }).action
      : undefined;

  if (action === "install") {
    const parsed = installSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid install request", details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const result = await installPackage(parsed.data.source, parsed.data.skillId);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ installed: result.installed });
  }

  if (action === "uninstall") {
    const parsed = uninstallSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid uninstall request", details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const result = await uninstallPackage(parsed.data.id);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
