/**
 * Notification store — reads JSON files from data/notifications/
 */

import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

export interface Notification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

const NOTIFICATIONS_DIR = path.join(process.cwd(), "data", "notifications");

function ensureDir() {
  if (!existsSync(NOTIFICATIONS_DIR)) {
    mkdirSync(NOTIFICATIONS_DIR, { recursive: true });
  }
}

export function listNotifications(): Notification[] {
  ensureDir();
  const files = readdirSync(NOTIFICATIONS_DIR).filter((f) => f.endsWith(".json"));
  const notifications: Notification[] = [];

  for (const file of files) {
    try {
      const raw = readFileSync(path.join(NOTIFICATIONS_DIR, file), "utf-8");
      notifications.push(JSON.parse(raw) as Notification);
    } catch {
      continue;
    }
  }

  return notifications.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function markNotificationRead(id: string): Notification | null {
  ensureDir();
  const filePath = path.join(NOTIFICATIONS_DIR, `${id}.json`);
  if (!existsSync(filePath)) return null;

  try {
    const notification = JSON.parse(readFileSync(filePath, "utf-8")) as Notification;
    notification.read = true;
    writeFileSync(filePath, JSON.stringify(notification, null, 2), "utf-8");
    return notification;
  } catch {
    return null;
  }
}

export function markAllRead(): number {
  const notifications = listNotifications();
  let count = 0;
  for (const n of notifications) {
    if (!n.read) {
      markNotificationRead(n.id);
      count++;
    }
  }
  return count;
}

export function getUnreadCount(): number {
  return listNotifications().filter((n) => !n.read).length;
}
