"use client";

import { useState } from "react";
import { CloudOff, RefreshCw } from "lucide-react";
import { useOffline } from "./offline-provider";
import { Button } from "@/components/ui/button";

export function OfflineSyncBanner() {
  const { isOffline, pendingCount } = useOffline();
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSync() {
    setSyncing(true);
    setMessage(null);
    try {
      const { flushOfflineQueue } = await import("@/lib/offline/mutations");
      const result = await flushOfflineQueue();
      if (result.synced > 0) {
        setMessage(`Synced ${result.synced} change${result.synced === 1 ? "" : "s"}`);
        window.dispatchEvent(new Event("notes-updated"));
        window.dispatchEvent(new Event("offline-data-refreshed"));
      } else if (result.remaining > 0) {
        setMessage(`${result.remaining} change(s) still waiting for server`);
      }
    } finally {
      setSyncing(false);
      setTimeout(() => setMessage(null), 4000);
    }
  }

  if (!isOffline && pendingCount === 0 && !message) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] max-w-md w-full px-4">
      <div className="flex items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 backdrop-blur-md px-4 py-3 shadow-lg">
        <CloudOff className="w-5 h-5 text-amber-500 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">
            {message ??
              (isOffline
                ? pendingCount > 0
                  ? `Offline — ${pendingCount} change${pendingCount === 1 ? "" : "s"} saved locally`
                  : "You're offline — edits save locally"
                : `${pendingCount} change${pendingCount === 1 ? "" : "s"} waiting to sync`)}
          </p>
          {!message && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {isOffline
                ? "Will sync automatically when the server is reachable"
                : "Tap sync to push pending changes"}
            </p>
          )}
        </div>
        {(pendingCount > 0 || isOffline) && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={syncing}
            onClick={() => void handleSync()}
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
            Sync
          </Button>
        )}
      </div>
    </div>
  );
}
