"use client";

import { useEffect, useState, useCallback } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

type ServerStatus = "online" | "offline" | "checking";

const PING_INTERVAL_MS = 60_000;
const PING_INTERVAL_OFFLINE_MS = 15_000;
const PING_TIMEOUT_MS = 10_000;

type HealthReport = {
  status?: "ok" | "degraded" | "error";
};

async function fetchHealthStatus(): Promise<ServerStatus> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), PING_TIMEOUT_MS);

  try {
    const res = await fetch("/api/health", {
      cache: "no-store",
      signal: controller.signal,
    });

    if (res.ok) return "online";

    if (res.status === 503) {
      const report = (await res.json().catch(() => null)) as HealthReport | null;
      return report?.status === "error" ? "offline" : "online";
    }

    return "offline";
  } catch {
    return "offline";
  } finally {
    window.clearTimeout(timer);
  }
}

export function ConnectivityBanner() {
  const [serverStatus, setServerStatus] = useState<ServerStatus>("checking");
  const [browserOnline, setBrowserOnline] = useState(true);

  const pingServer = useCallback(async () => {
    if (typeof window === "undefined") return;
    if (!navigator.onLine) {
      setServerStatus("offline");
      return;
    }

    setServerStatus((prev) => (prev === "offline" ? "checking" : prev));
    setServerStatus(await fetchHealthStatus());
  }, []);

  useEffect(() => {
    setBrowserOnline(navigator.onLine);

    function onOnline() {
      setBrowserOnline(true);
      void pingServer();
    }
    function onOffline() {
      setBrowserOnline(false);
      setServerStatus("offline");
    }
    function onVisible() {
      if (document.visibilityState === "visible") {
        void pingServer();
      }
    }

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisible);

    void pingServer();

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pingServer]);

  useEffect(() => {
    const intervalMs =
      serverStatus === "offline" ? PING_INTERVAL_OFFLINE_MS : PING_INTERVAL_MS;

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void pingServer();
      }
    }, intervalMs);

    return () => window.clearInterval(interval);
  }, [pingServer, serverStatus]);

  async function handleReconnect() {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: "SKIP_WAITING" });
      }
      await reg?.update().catch(() => undefined);
    }
    window.location.reload();
  }

  if (serverStatus === "online" || serverStatus === "checking") {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[100] max-w-lg mx-auto rounded-xl border border-amber-500/40 bg-amber-500/10 backdrop-blur-md px-4 py-3 shadow-lg">
      <div className="flex items-start gap-3">
        <WifiOff className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">Server unreachable</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {browserOnline
              ? "You're online, but Life OS can't reach the server. It will retry automatically — or tap Reconnect to reload now."
              : "No network connection. Cached pages may still open, but saves need the server. Unsaved edits stay in the editor until you're back online."}
          </p>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={() => void handleReconnect()}>
          <RefreshCw className="w-4 h-4" />
          Reconnect
        </Button>
      </div>
    </div>
  );
}
