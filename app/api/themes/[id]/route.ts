import { NextRequest, NextResponse } from "next/server";
import {
  getTheme,
  saveCustomTheme,
  deleteCustomTheme,
  isBuiltinThemeId,
  isCustomThemeOnDisk,
} from "@/lib/themes/store";
import { readSettings, writeSettings } from "@/lib/settings/store";
import type { ThemeDefinition } from "@/lib/themes/types";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const theme = getTheme(id);
  if (!theme) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ theme });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const existing = getTheme(id);
  if (!existing || isBuiltinThemeId(id)) {
    return NextResponse.json({ error: "Cannot edit builtin theme" }, { status: 400 });
  }

  const body = (await request.json()) as Partial<ThemeDefinition>;
  const updated = saveCustomTheme({ ...existing, ...body, id, type: "custom" });
  return NextResponse.json({ theme: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (isBuiltinThemeId(id)) {
    return NextResponse.json({ error: "Cannot delete built-in theme" }, { status: 400 });
  }
  if (!isCustomThemeOnDisk(id)) {
    return NextResponse.json({ error: "Theme not found" }, { status: 404 });
  }
  if (!deleteCustomTheme(id)) {
    return NextResponse.json({ error: "Failed to delete theme" }, { status: 500 });
  }

  const settings = readSettings();
  const fallbackThemeId = "dark-neutral";
  let activeThemeId = settings.activeThemeId;
  if (settings.activeThemeId === id) {
    writeSettings({ activeThemeId: fallbackThemeId });
    activeThemeId = fallbackThemeId;
  }

  return NextResponse.json({ deleted: true, activeThemeId });
}
