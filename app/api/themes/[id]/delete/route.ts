import { NextResponse } from "next/server";
import {
  deleteCustomTheme,
  isBuiltinThemeId,
  isCustomThemeOnDisk,
} from "@/lib/themes/store";
import { readSettings, writeSettings } from "@/lib/settings/store";

export async function POST(
  _req: Request,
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
