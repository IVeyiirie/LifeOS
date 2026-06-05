import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { existsSync } from "node:fs";
import { saveThemeWallpaper } from "@/lib/themes/store";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const formData = await request.formData();
  const file = formData.get("wallpaper") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file" }, { status: 400 });
  }

  const uploadsDir = path.join(process.cwd(), ".rpiv", "themes", id);
  if (!existsSync(uploadsDir)) {
    await mkdir(uploadsDir, { recursive: true });
  }

  const ext = file.name.endsWith(".jpg") ? ".jpg" : ".png";
  const tempPath = path.join(uploadsDir, `wallpaper${ext}`);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(tempPath, buffer);

  return NextResponse.json({ wallpaper: `/api/themes/${id}/wallpaper` });
}
