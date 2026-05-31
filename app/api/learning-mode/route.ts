import { NextResponse } from "next/server";
import { z } from "zod";

import { LEARNING_MODE_COOKIE } from "@/lib/learning-mode";

const bodySchema = z.object({
  enabled: z.boolean(),
});

export async function POST(request: Request) {
  const json: unknown = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid body", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const response = NextResponse.json({ enabled: parsed.data.enabled });
  response.cookies.set(LEARNING_MODE_COOKIE, parsed.data.enabled ? "1" : "0", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}

export async function GET() {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const enabled = store.get(LEARNING_MODE_COOKIE)?.value === "1";
  return NextResponse.json({ enabled });
}
