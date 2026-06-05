import { NextResponse } from "next/server";
import { readSettings } from "@/lib/settings/store";
import { getTheme } from "@/lib/themes/store";
import { getAvatarUrl } from "@/lib/themes/store";

export async function GET() {
  const settings = readSettings();
  const theme = getTheme(settings.activeThemeId) ?? getTheme("dark-neutral")!;

  return NextResponse.json({
    theme,
    activeThemeId: settings.activeThemeId,
    displayName: settings.displayName,
    avatarUrl: getAvatarUrl(),
  });
}
