import { NextResponse } from "next/server";
import { markNotificationRead } from "@/lib/notifications/store";

export async function PUT(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const notification = markNotificationRead(id);
  if (!notification) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(notification);
}
