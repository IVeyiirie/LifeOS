"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { NoteSaveSyncStep } from "@/lib/offline/note-drafts";

const STORE_LABELS: Record<string, string> = {
  postgres: "Postgres",
  neo4j: "Neo4j",
  qdrant: "Qdrant",
  learning: "Learning",
};

type SyncStatusToastProps = {
  sync?: NoteSaveSyncStep[] | null;
  visible: boolean;
};

export function SyncStatusToast({ sync, visible }: SyncStatusToastProps) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (visible && sync && sync.length > 0) {
      setShow(true);
      const timer = window.setTimeout(() => setShow(false), 5000);
      return () => window.clearTimeout(timer);
    }
    setShow(false);
  }, [visible, sync]);

  if (!sync || sync.length === 0) return null;

  const failed = sync.filter((s) => !s.ok);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[85] max-w-md w-full px-4"
        >
          <div className="rounded-xl border border-border/60 bg-card/95 backdrop-blur-md px-4 py-3 shadow-lg">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
              Sync status
            </p>
            <div className="flex flex-wrap gap-1.5">
              {sync.map((step) => (
                <span
                  key={step.store}
                  title={step.message}
                  className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                    step.ok
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                  }`}
                >
                  {STORE_LABELS[step.store] ?? step.store}
                  {step.ok ? " ✓" : " …"}
                </span>
              ))}
            </div>
            {failed.length > 0 && (
              <p className="text-xs text-muted-foreground mt-2">
                Note saved locally — {failed.map((f) => STORE_LABELS[f.store] ?? f.store).join(", ")}{" "}
                {failed.length === 1 ? "was" : "were"} unavailable
              </p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
