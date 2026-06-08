"use client";

export type Reachability = "online" | "offline" | "checking";

let cachedReachability: Reachability = "checking";
let lastCheckAt = 0;
const CHECK_TTL_MS = 5_000;

export function isBrowserOnline(): boolean {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

export async function canReachServer(force = false): Promise<boolean> {
  if (!isBrowserOnline()) return false;

  const now = Date.now();
  if (!force && now - lastCheckAt < CHECK_TTL_MS && cachedReachability !== "checking") {
    return cachedReachability === "online";
  }

  cachedReachability = "checking";
  try {
    const res = await fetch("/api/health", {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(4_000),
    });
    if (!res.ok) {
      cachedReachability = "offline";
      lastCheckAt = now;
      return false;
    }
    const data = (await res.json()) as { status?: string };
    const ok = data.status !== "error";
    cachedReachability = ok ? "online" : "offline";
    lastCheckAt = now;
    return ok;
  } catch {
    cachedReachability = "offline";
    lastCheckAt = now;
    return false;
  }
}

export function getCachedReachability(): Reachability {
  return cachedReachability;
}

export function markOffline(): void {
  cachedReachability = "offline";
  lastCheckAt = Date.now();
}

export function markOnline(): void {
  cachedReachability = "online";
  lastCheckAt = Date.now();
}
