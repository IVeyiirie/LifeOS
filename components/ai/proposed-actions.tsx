"use client";

import { useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface ProposedAction {
  id: string;
  label: string;
  description: string;
  payload: { type: string; [key: string]: unknown };
  createdAt: string;
}

interface ProposedActionsProps {
  actions: ProposedAction[];
  onResolved?: (id: string, status: "approved" | "rejected") => void;
}

export function ProposedActions({ actions, onResolved }: ProposedActionsProps) {
  const [pending, setPending] = useState<string | null>(null);
  const [resolved, setResolved] = useState<Record<string, "approved" | "rejected">>({});

  if (actions.length === 0) return null;

  async function handle(id: string, approve: boolean) {
    setPending(id);
    try {
      const res = await fetch(`/api/agent/actions/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: approve ? "approve" : "reject" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Action failed");
      }
      const status = approve ? "approved" : "rejected";
      setResolved((prev) => ({ ...prev, [id]: status }));
      onResolved?.(id, status);
    } catch (e) {
      console.error(e);
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-2 mt-3">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        Awaiting your approval
      </p>
      {actions.map((action) => {
        const status = resolved[action.id];
        return (
          <div
            key={action.id}
            className="flex items-start gap-3 rounded-lg border border-border/50 bg-background/60 p-3"
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{action.label}</p>
              <p className="text-xs text-muted-foreground truncate">{action.description}</p>
              {status && (
                <p className="text-xs mt-1 text-muted-foreground capitalize">{status}</p>
              )}
            </div>
            {!status && (
              <div className="flex gap-1 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 px-2"
                  disabled={pending === action.id}
                  onClick={() => handle(action.id, false)}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
                <Button
                  size="sm"
                  className="h-8 px-2"
                  disabled={pending === action.id}
                  onClick={() => handle(action.id, true)}
                >
                  {pending === action.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
