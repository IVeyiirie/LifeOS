"use client";

import Link from "next/link";
import { ArrowLeft, Zap } from "lucide-react";
import RuleEditor from "@/components/automation/rule-editor";

export default function NewRulePage() {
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
        // ignore invalid JSON
      }
    }

    const res = await fetch("/api/automation/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error ?? `HTTP ${res.status}`);
    }
  }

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
            <h1 className="text-2xl font-bold tracking-tight">New Rule</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Create an automation rule
            </p>
          </div>
        </div>
      </div>

      <RuleEditor
        onSave={handleSave}
        mode="create"
      />
    </div>
  );
}
