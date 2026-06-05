"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

export function useDebouncedSave(
  saveFn: () => Promise<boolean>,
  delayMs = 2000,
) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveFnRef = useRef(saveFn);
  saveFnRef.current = saveFn;

  const flush = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setStatus("saving");
    try {
      const ok = await saveFnRef.current();
      setStatus(ok ? "saved" : "error");
      if (ok) {
        setTimeout(() => setStatus("idle"), 2000);
      }
      return ok;
    } catch {
      setStatus("error");
      return false;
    }
  }, []);

  const schedule = useCallback(() => {
    setStatus("pending");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void flush();
    }, delayMs);
  }, [delayMs, flush]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { status, schedule, flush };
}
