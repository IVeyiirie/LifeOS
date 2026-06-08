"use client";

import { useOffline } from "./offline-provider";

/** Hides AI surfaces when offline per product spec. */
export function OfflineAiGate({ children }: { children: React.ReactNode }) {
  const { isOffline } = useOffline();
  if (isOffline) return null;
  return <>{children}</>;
}
