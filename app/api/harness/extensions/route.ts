import { NextRequest, NextResponse } from "next/server";
import {
  readExtensionFile,
  writeExtensionFile,
} from "@/lib/agents/harness/extension-loader";
import { refreshHarnessRegistry } from "@/lib/agents/harness/registry";
import { z } from "zod";

export async function GET(request: NextRequest) {
  const filename = request.nextUrl.searchParams.get("file");
  if (!filename) {
    return NextResponse.json({ error: "file query param required" }, { status: 400 });
  }

  const content = await readExtensionFile(filename);
  if (content === null) {
    return NextResponse.json({ error: "Extension not found" }, { status: 404 });
  }

  return NextResponse.json({ filename, content });
}

const writeSchema = z.object({
  filename: z.string().min(1).max(120),
  content: z.string().max(100_000),
});

export async function PUT(request: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { error: "Extension editing is only available in development" },
      { status: 403 },
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = writeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const result = await writeExtensionFile(parsed.data.filename, parsed.data.content);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  const catalog = await refreshHarnessRegistry();
  return NextResponse.json({ ok: true, catalog });
}
