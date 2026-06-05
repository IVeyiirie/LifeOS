import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { existsSync } from "node:fs";
import { getAvatarPath } from "@/lib/themes/store";
import { readFileSync } from "node:fs";

const UPLOADS_DIR = path.join(process.cwd(), "data", "uploads");

export async function GET() {
  const avatarPath = getAvatarPath();
  if (!avatarPath) {
    return NextResponse.json({ error: "No avatar" }, { status: 404 });
  }

  const ext = path.extname(avatarPath).toLowerCase();
  const contentType =
    ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";

  return new NextResponse(readFileSync(avatarPath), {
    headers: { "Content-Type": contentType, "Cache-Control": "no-cache" },
  });
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("avatar") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file" }, { status: 400 });
  }

  if (!existsSync(UPLOADS_DIR)) {
    await mkdir(UPLOADS_DIR, { recursive: true });
  }

  const ext = file.type.includes("jpeg") ? ".jpg" : ".png";
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(UPLOADS_DIR, `avatar${ext}`), buffer);

  return NextResponse.json({ avatarUrl: "/api/profile/avatar" });
}
