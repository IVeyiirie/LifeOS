import { NextResponse } from "next/server";
import {
  listNotifications,
  markAllRead,
  getUnreadCount,
} from "@/lib/notifications/store";

export async function GET() {
  const notifications = listNotifications();
  const unreadCount = getUnreadCount();
  return NextResponse.json({ notifications, unreadCount });
}

export async function PUT() {
  const count = markAllRead();
  return NextResponse.json({ marked: count });
}
