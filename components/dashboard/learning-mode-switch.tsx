"use client";

import { useState, useTransition, useEffect } from "react";
import { Sparkles, Brain, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function LearningModeSwitch() {
  const [enabled, setEnabled] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    fetch("/api/learning-mode")
      .then((res) => res.json())
      .then((data) => {
        if (typeof data.enabled === "boolean") setEnabled(data.enabled);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const toggle = () => {
    startTransition(async () => {
      try {
        const res = await fetch("/api/learning-mode", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ enabled: !enabled }),
        });
        if (res.ok) setEnabled(!enabled);
      } catch {
        // ignore
      }
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl glass-panel p-5 card-hover"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Brain className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="font-semibold">Learning Mode</h2>
            <p className="text-sm text-muted-foreground mt-0.5 max-w-sm">
              When enabled, your notes are indexed to AI memory — helping
              discover patterns and connections across your knowledge base.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mt-5 pt-4 border-t border-border/30">
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full transition-colors ${
              enabled ? "bg-success" : "bg-muted-foreground/30"
            }`}
          />
          <span className="text-sm text-muted-foreground">
            {enabled ? "Active — AI indexing enabled" : "Inactive"}
          </span>
        </div>
        <button
          onClick={toggle}
          disabled={isPending || !loaded}
          className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary/30 ${
            enabled ? "bg-primary" : "bg-muted"
          }`}
        >
          <motion.span
            layout
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm ring-1 ring-border/30 ${
              enabled ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {isPending && (
        <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
          <Loader2 className="w-3 h-3 animate-spin" />
          Saving...
        </div>
      )}
    </motion.div>
  );
}
