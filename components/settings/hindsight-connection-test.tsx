"use client";

import { useState } from "react";
import { Loader2, PlugZap } from "lucide-react";
import { Button } from "@/components/ui/button";

type HindsightStatus = {
  ok: boolean;
  message?: string;
};

export function HindsightConnectionTest() {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<HindsightStatus | null>(null);

  async function testConnection() {
    setTesting(true);
    setResult(null);
    try {
      const res = await fetch("/api/hindsight/status");
      const data = (await res.json()) as HindsightStatus;
      setResult(data);
    } catch {
      setResult({ ok: false, message: "Request failed" });
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="rounded-xl border border-border/50 bg-muted/20 p-3 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Hindsight connection</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Ping API, verify bank, and confirm Learning Mode can index notes.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={testing}
          onClick={() => void testConnection()}
        >
          {testing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <PlugZap className="w-4 h-4" />
          )}
          Test
        </Button>
      </div>
      {result && (
        <p
          className={`text-xs ${
            result.ok ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"
          }`}
        >
          {result.ok ? "Connected — bank ready" : result.message ?? "Connection failed"}
        </p>
      )}
    </div>
  );
}
