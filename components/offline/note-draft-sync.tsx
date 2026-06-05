"use client";

import { useEffect, useState } from "react";
import { CloudOff, RefreshCw } from "lucide-react";
import {
  countPendingNoteDrafts,
  flushPendingNoteDrafts,
} from "@/lib/offline/note-drafts";
import { Button } from "@/components/ui/button";

/** Flushes offline note drafts when connectivity returns. */
export function NoteDraftSync() {
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refreshCount = async () => {
    setPending(await countPendingNoteDrafts());
  };

  const flush = async () => {
    if (syncing) return;
    setSyncing(true);
    setMessage(null);
    try {
      const result = await flushPendingNoteDrafts();
      await refreshCount();
      if (result.synced > 0) {
        setMessage(`Synced ${result.synced} offline note${result.synced === 1 ? "" : "s"}`);
        window.dispatchEvent(new Event("notes-updated"));
        window.dispatchEvent(new Event("note-drafts-flushed"));
      } else if (result.remaining > 0) {
        setMessage(`${result.remaining} draft(s) still waiting for server`);
      }
    } finally {
      setSyncing(false);
      setTimeout(() => setMessage(null), 4000);
    }
  };

  useEffect(() => {
    void refreshCount();

    function onOnline() {
      void flush();
    }
    function onDraftQueued() {
      void refreshCount();
    }

    window.addEventListener("online", onOnline);
    window.addEventListener("note-draft-queued", onDraftQueued);
    window.addEventListener("note-drafts-flushed", onDraftQueued);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("note-draft-queued", onDraftQueued);
      window.removeEventListener("note-drafts-flushed", onDraftQueued);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (pending === 0 && !message) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] max-w-md w-full px-4">
      <div className="flex items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 backdrop-blur-md px-4 py-3 shadow-lg">
        <CloudOff className="w-5 h-5 text-amber-500 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">
            {message ?? `${pending} note draft${pending === 1 ? "" : "s"} saved offline`}
          </p>
          {!message && (
            <p className="text-xs text-muted-foreground mt-0.5">
              Will sync automatically when you&apos;re back online
            </p>
          )}
        </div>
        {pending > 0 && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={syncing}
            onClick={() => void flush()}
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
            Sync
          </Button>
        )}
      </div>
    </div>
  );
}
