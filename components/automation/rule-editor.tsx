"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Loader2,
  Check,
  AlertCircle,
  Info,
  ToggleLeft,
  Code,
  Zap,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import TriggerInput, {
  type TriggerConfig,
} from "@/components/automation/trigger-input";
import ActionBuilder, {
  type ActionConfig,
} from "@/components/automation/action-builder";

interface RuleFormData {
  name: string;
  description: string;
  enabled: boolean;
  trigger: TriggerConfig;
  conditions: string;
  actions: ActionConfig[];
}

interface RuleEditorProps {
  initial?: RuleFormData;
  ruleId?: string;
  onSave: (data: RuleFormData) => Promise<void>;
  mode: "create" | "edit";
}

const DEFAULT_FORM: RuleFormData = {
  name: "",
  description: "",
  enabled: true,
  trigger: { type: "cron", expression: "" },
  conditions: "",
  actions: [],
};

export default function RuleEditor({
  initial,
  ruleId,
  onSave,
  mode,
}: RuleEditorProps) {
  const router = useRouter();
  const [form, setForm] = useState<RuleFormData>(initial ?? DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function updateField<K extends keyof RuleFormData>(
    key: K,
    value: RuleFormData[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaveError(null);
  }

  async function handleSave() {
    if (!form.name.trim()) {
      setSaveError("Rule name is required");
      return;
    }
    if (form.actions.length === 0) {
      setSaveError("At least one action is required");
      return;
    }
    if (form.trigger.type === "cron" && !form.trigger.expression?.trim()) {
      setSaveError("Cron expression is required for schedule triggers");
      return;
    }
    if (form.trigger.type === "event" && !form.trigger.eventType?.trim()) {
      setSaveError("Event type is required for event triggers");
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      await onSave(form);
      setSaved(true);
      setTimeout(() => {
        router.push("/dashboard/automation");
      }, 800);
    } catch (e) {
      setSaveError(
        e instanceof Error ? e.message : "Failed to save rule",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-8 animate-fade-in">
      {/* Validation error banner */}
      {saveError && (
        <div className="flex items-start gap-2.5 p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-sm">
          <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
          <span className="text-destructive">{saveError}</span>
        </div>
      )}

      {/* 1. Basic Info */}
      <Section icon={<Info className="w-4 h-4" />} title="Basic Info">
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1.5">
              Rule Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              placeholder="e.g. Daily Morning Digest"
              className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1.5">
              Description (optional)
            </label>
            <textarea
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="What does this rule do?"
              rows={2}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>
        </div>
      </Section>

      {/* 2. Trigger */}
      <Section icon={<ToggleLeft className="w-4 h-4" />} title="Trigger">
        <TriggerInput
          value={form.trigger}
          onChange={(trigger) => updateField("trigger", trigger)}
        />
      </Section>

      {/* 3. Conditions (future) */}
      <Section icon={<Code className="w-4 h-4" />} title="Conditions (optional)">
        <div className="space-y-2">
          <textarea
            value={form.conditions}
            onChange={(e) => updateField("conditions", e.target.value)}
            placeholder='{"minMood": 7, "hasNotes": true}'
            rows={3}
            className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
          />
          <p className="text-xs text-muted-foreground">
            JSON object of condition expressions. Conditions are evaluated before
            actions execute. Leave empty to skip conditions.
          </p>
        </div>
      </Section>

      {/* 4. Actions */}
      <Section icon={<Zap className="w-4 h-4" />} title="Actions">
        <ActionBuilder
          actions={form.actions}
          onChange={(actions) => updateField("actions", actions)}
        />
      </Section>

      {/* Bottom bar */}
      <div className="sticky bottom-0 bg-background/90 backdrop-blur-lg border-t border-border/40 -mx-6 px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-xs font-medium text-muted-foreground">
            Enable immediately
          </label>
          <Switch
            checked={form.enabled}
            onCheckedChange={(v) => updateField("enabled", v)}
          />
        </div>
        <div className="flex items-center gap-3">
          {saved && (
            <span className="flex items-center gap-1 text-xs text-green-500 font-medium">
              <Check className="w-3.5 h-3.5" />
              Saved!
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:hover:scale-100"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? "Saving..." : mode === "create" ? "Create Rule" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="text-primary">{icon}</div>
        <h2 className="font-semibold text-sm">{title}</h2>
      </div>
      {children}
    </div>
  );
}


