"use client";

import { useState } from "react";
import { Check, Loader2, MessageSquarePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ActionResolutionOutcome } from "@/lib/agents/harness/chat-interaction";

export interface ProposedAction {
  id: string;
  label: string;
  description: string;
  payload: { type: string; [key: string]: unknown };
  createdAt: string;
}

type ApprovalMode = "approve_all" | "approve_selected" | "reject_all" | "explain";

interface ProposedActionsProps {
  actions: ProposedAction[];
  disabled?: boolean;
  onComplete?: (outcomes: ActionResolutionOutcome[]) => void | Promise<void>;
}

export function ProposedActions({
  actions,
  disabled,
  onComplete,
}: ProposedActionsProps) {
  const [mode, setMode] = useState<ApprovalMode | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(actions.map((a) => a.id)),
  );
  const [explainText, setExplainText] = useState("");
  const [pending, setPending] = useState(false);
  const [resolved, setResolved] = useState(false);
  const [outcomeSummary, setOutcomeSummary] = useState<string | null>(null);

  if (actions.length === 0) return null;
  if (resolved) {
    return (
      <div className="mt-3 text-xs text-muted-foreground rounded-lg border border-border/40 bg-muted/30 px-3 py-2">
        {outcomeSummary ?? "Actions resolved"}
      </div>
    );
  }

  async function executeAction(
    action: ProposedAction,
    approve: boolean,
  ): Promise<ActionResolutionOutcome> {
    try {
      const res = await fetch(`/api/agent/actions/${action.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: approve ? "approve" : "reject" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Action failed");
      }
      return {
        id: action.id,
        label: action.label,
        description: action.description,
        status: approve ? "approved" : "rejected",
      };
    } catch (e) {
      return {
        id: action.id,
        label: action.label,
        description: action.description,
        status: approve ? "approved" : "rejected",
        error: e instanceof Error ? e.message : "Failed",
      };
    }
  }

  async function handleContinue() {
    if (!mode) return;
    setPending(true);

    try {
      if (mode === "explain") {
        const text = explainText.trim();
        if (!text) return;
        const outcomes: ActionResolutionOutcome[] = [];
        for (const action of actions) {
          outcomes.push(await executeAction(action, false));
        }
        setOutcomeSummary("You asked to explain instead");
        setResolved(true);
        await onComplete?.([
          ...outcomes,
          {
            id: "explain",
            label: "Explain instead",
            description: text,
            status: "rejected",
          },
        ]);
        return;
      }

      const outcomes: ActionResolutionOutcome[] = [];
      for (const action of actions) {
        let approve = false;
        if (mode === "approve_all") approve = true;
        else if (mode === "reject_all") approve = false;
        else if (mode === "approve_selected") approve = selectedIds.has(action.id);

        outcomes.push(await executeAction(action, approve));
      }

      const approved = outcomes.filter((o) => o.status === "approved" && !o.error).length;
      const rejected = outcomes.filter((o) => o.status === "rejected").length;
      const failed = outcomes.filter((o) => o.error).length;
      const parts: string[] = [];
      if (approved) parts.push(`${approved} applied`);
      if (rejected) parts.push(`${rejected} skipped`);
      if (failed) parts.push(`${failed} failed`);
      setOutcomeSummary(parts.join(" · ") || "Done");
      setResolved(true);
      await onComplete?.(outcomes);
    } finally {
      setPending(false);
    }
  }

  const modes: { id: ApprovalMode; label: string; icon?: React.ReactNode }[] =
    actions.length === 1
      ? [
          { id: "approve_all", label: "Approve", icon: <Check className="w-3.5 h-3.5" /> },
          { id: "reject_all", label: "Skip", icon: <X className="w-3.5 h-3.5" /> },
          {
            id: "explain",
            label: "Explain instead",
            icon: <MessageSquarePlus className="w-3.5 h-3.5" />,
          },
        ]
      : [
          { id: "approve_all", label: `Approve all (${actions.length})` },
          { id: "approve_selected", label: "Approve selected" },
          { id: "reject_all", label: "Skip all" },
          {
            id: "explain",
            label: "Explain what I'd change",
            icon: <MessageSquarePlus className="w-3.5 h-3.5" />,
          },
        ];

  const showItemList = mode === "approve_selected";
  const showExplain = mode === "explain";

  return (
    <div className="space-y-3 mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
      <p className="text-sm font-medium">
        {actions.length === 1
          ? "Apply this change?"
          : `Apply these ${actions.length} changes?`}
      </p>

      <div className="flex flex-wrap gap-1.5">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            disabled={disabled || pending}
            onClick={() => setMode(m.id)}
            className={`inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg border transition-colors ${
              mode === m.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border/60 bg-background/80 hover:bg-muted/60"
            }`}
          >
            {m.icon}
            {m.label}
          </button>
        ))}
      </div>

      {showItemList && (
        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {actions.map((action) => {
            const checked = selectedIds.has(action.id);
            return (
              <label
                key={action.id}
                className="flex items-start gap-2 text-xs rounded-lg border border-border/40 bg-background/60 px-2.5 py-2 cursor-pointer hover:bg-muted/40"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={pending}
                  onChange={() => {
                    setSelectedIds((prev) => {
                      const next = new Set(prev);
                      if (next.has(action.id)) next.delete(action.id);
                      else next.add(action.id);
                      return next;
                    });
                  }}
                  className="mt-0.5"
                />
                <span className="min-w-0">
                  <span className="font-medium block">{action.label}</span>
                  <span className="text-muted-foreground truncate block">
                    {action.description}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      )}

      {!showItemList && !showExplain && mode && mode !== "approve_all" && mode !== "reject_all" && (
        <ul className="text-xs text-muted-foreground space-y-0.5 max-h-32 overflow-y-auto">
          {actions.map((a) => (
            <li key={a.id} className="truncate">
              · {a.label}: {a.description}
            </li>
          ))}
        </ul>
      )}

      {showExplain && (
        <textarea
          value={explainText}
          onChange={(e) => setExplainText(e.target.value)}
          placeholder="Tell the agent what you'd change instead…"
          disabled={pending}
          rows={3}
          className="w-full text-xs rounded-lg border border-border/50 bg-background px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      )}

      {mode && (
        <Button
          size="sm"
          disabled={
            disabled ||
            pending ||
            (mode === "explain" && !explainText.trim()) ||
            (mode === "approve_selected" && selectedIds.size === 0)
          }
          onClick={handleContinue}
          className="h-8"
        >
          {pending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
          Continue
        </Button>
      )}
    </div>
  );
}
