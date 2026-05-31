"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Zap, Loader2, AlertCircle } from "lucide-react";
import RuleEditor from "@/components/automation/rule-editor";
import type { ActionConfig } from "@/components/automation/action-builder";

interface AutomationRule {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  trigger: { type: "cron" | "event"; expression?: string; eventType?: string };
  conditions?: Record<string, unknown>;
  actions: ActionConfig[];
  createdAt: string;
  updatedAt: string;
  lastRunAt?: string;
  lastRunSuccess?: boolean;
  runCount: number;
}

export default function EditRulePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [rule, setRule] = useState<AutomationRule | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRule();
  }, [id]);

  async function fetchRule() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/automation/rules/${id}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setRule(data.rule);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load rule");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(formData: {
    name: string;
    description: string;
    enabled: boolean;
    trigger: { type: "cron" | "event"; expression?: string; eventType?: string; filters?: Record<string, unknown> };
    conditions: string;
    actions: Array<{ type: string; [key: string]: unknown }>;
  }) {
    const body: Record<string, unknown> = {
      name: formData.name,
      description: formData.description || undefined,
      enabled: formData.enabled,
      trigger:
        formData.trigger.type === "cron"
          ? { type: "cron" as const, expression: formData.trigger.expression ?? "" }
          : { type: "event" as const, eventType: formData.trigger.eventType ?? "" },
      actions: formData.actions,
    };

    if (formData.conditions) {
      try {
        body.conditions = JSON.parse(formData.conditions);
      } catch {
        // keep as string if invalid JSON
      }
    }

    const res = await fetch(`/api/automation/rules/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error ?? `HTTP ${res.status}`);
    }
  }

  // ── Loading ─────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="h-8 w-48 bg-muted rounded" />
        <div className="h-64 bg-muted/50 rounded-xl" />
      </div>
    );
  }

  // ── Error ───────────────────────────────────────────────────────

  if (error || !rule) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/automation"
            className="p-2 rounded-lg hover:bg-muted/60 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight">Edit Rule</h1>
        </div>
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-3" />
          <p className="text-sm font-medium text-destructive mb-1">
            {error ?? "Rule not found"}
          </p>
          <p className="text-xs text-muted-foreground mb-4">
            The automation rule could not be loaded.
          </p>
          <button
            onClick={fetchRule}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Loader2 className="w-4 h-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  // ── Editor ──────────────────────────────────────────────────────

  const initial = {
    name: rule.name,
    description: rule.description ?? "",
    enabled: rule.enabled,
    trigger: rule.trigger as { type: "cron" | "event"; expression?: string; eventType?: string },
    conditions: rule.conditions ? JSON.stringify(rule.conditions, null, 2) : "",
    actions: rule.actions as ActionConfig[],
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard/automation"
          className="p-2 rounded-lg hover:bg-muted/60 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Zap className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Edit Rule</h1>
            <p className="text-sm text-muted-foreground mt-0.5 line-clamp-1">
              {rule.name}
            </p>
          </div>
        </div>
      </div>

      <RuleEditor
        initial={initial}
        ruleId={id}
        onSave={handleSave}
        mode="edit"
      />
    </div>
  );
}
