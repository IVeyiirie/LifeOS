/**
 * Notification store — reads/writes JSON files in data/notifications/
 */

import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

export type NotificationSource = "day-engine" | "automation" | "inbox" | "harness" | "system";

export interface Notification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  href?: string;
  source?: NotificationSource;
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

export function createNotification(input: {
  title: string;
  body: string;
  href?: string;
  source?: NotificationSource;
}): Notification {
  ensureDir();
  const notification: Notification = {
    id: randomUUID(),
    title: input.title,
    body: input.body,
    createdAt: new Date().toISOString(),
    read: false,
    href: input.href,
    source: input.source ?? "system",
  };
  writeFileSync(
    path.join(NOTIFICATIONS_DIR, `${notification.id}.json`),
    JSON.stringify(notification, null, 2),
    "utf-8",
  );
  return notification;
}

/** Skip duplicate day-engine alerts for the same title on the same calendar day. */
export function createNotificationIfNew(input: {
  title: string;
  body: string;
  href?: string;
  source?: NotificationSource;
}): Notification | null {
  const today = new Date().toISOString().split("T")[0]!;
  const exists = listNotifications().some(
    (n) =>
      n.source === input.source &&
      n.title === input.title &&
      n.createdAt.startsWith(today),
  );
  if (exists) return null;
  return createNotification(input);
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
