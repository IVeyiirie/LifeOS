import { NextRequest, NextResponse } from "next/server";
import { captureSchema } from "@/lib/inbox/schemas";
import { createInboxItem, listInboxItems } from "@/lib/inbox";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const status = request.nextUrl.searchParams.get("status") as
    | "pending"
    | "triaged"
    | "dismissed"
    | null;
  const items = listInboxItems(status ?? undefined);
  return NextResponse.json({ items });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = captureSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid capture", details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const item = createInboxItem(parsed.data.text);
  return NextResponse.json({ item }, { status: 201 });
}
