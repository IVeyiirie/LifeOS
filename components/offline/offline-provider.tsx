"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { canReachServer, getCachedReachability, markOffline, markOnline } from "@/lib/offline/connectivity";
import { countSyncQueue } from "@/lib/offline/sync-queue";
import { flushOfflineQueue, hydrateOfflineMirror } from "@/lib/offline/mutations";
import { migrateLegacyNoteDrafts } from "@/lib/offline/migrate";
import { getOfflineMeta } from "@/lib/offline/local-store";

type OfflineContextValue = {
  isOffline: boolean;
  pendingCount: number;
  lastHydratedAt: number | null;
  refresh: () => Promise<void>;
  syncNow: () => Promise<void>;
};

const OfflineContext = createContext<OfflineContextValue>({
  isOffline: false,
  pendingCount: 0,
  lastHydratedAt: null,
  refresh: async () => {},
  syncNow: async () => {},
});

export function useOffline() {
  return useContext(OfflineContext);
}

export function OfflineProvider({ children }: { children: React.ReactNode }) {
  const [isOffline, setIsOffline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastHydratedAt, setLastHydratedAt] = useState<number | null>(null);

  const refreshStatus = useCallback(async () => {
    const online = await canReachServer();
    setIsOffline(!online);
    setPendingCount(await countSyncQueue());
    const meta = await getOfflineMeta();
    setLastHydratedAt(meta.lastHydratedAt);
  }, []);

  const syncNow = useCallback(async () => {
    await flushOfflineQueue();
    await refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    void migrateLegacyNoteDrafts().then(() => refreshStatus());
    void refreshStatus();
    void hydrateOfflineMirror().then(() => refreshStatus());

    function onOnline() {
      markOnline();
      void hydrateOfflineMirror().then(() => flushOfflineQueue()).then(() => refreshStatus());
    }
    function onOffline() {
      markOffline();
      void refreshStatus();
    }
    function onQueueChanged() {
      void refreshStatus();
    }
    function onHydrated() {
      void refreshStatus();
    }

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("offline-queue-changed", onQueueChanged);
    window.addEventListener("offline-queue-flushed", onQueueChanged);
    window.addEventListener("offline-data-hydrated", onHydrated);
    window.addEventListener("note-draft-queued", onQueueChanged);

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible" && getCachedReachability() !== "checking") {
        void canReachServer().then((online) => {
          setIsOffline(!online);
        });
      }
    }, 30_000);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("offline-queue-changed", onQueueChanged);
      window.removeEventListener("offline-queue-flushed", onQueueChanged);
      window.removeEventListener("offline-data-hydrated", onHydrated);
      window.removeEventListener("note-draft-queued", onQueueChanged);
      window.clearInterval(interval);
    };
  }, [refreshStatus]);

  useEffect(() => {
    document.documentElement.dataset.offline = isOffline ? "true" : "false";
  }, [isOffline]);

  return (
    <OfflineContext.Provider value={{ isOffline, pendingCount, lastHydratedAt, refresh: refreshStatus, syncNow }}>
      {children}
    </OfflineContext.Provider>
  );
}
