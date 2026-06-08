"use client";

import { useEffect, useState } from "react";
import { Key, Brain, Bell, Check, Palette, BarChart3, Sparkles } from "lucide-react";
import ThemeSettings from "@/components/settings/theme-settings";
import AiUsagePanel from "@/components/settings/ai-usage-panel";
import { HindsightConnectionTest } from "@/components/settings/hindsight-connection-test";
import { HarnessEditorPanel } from "@/components/settings/harness-editor";
import { ScheduledJobsPanel } from "@/components/settings/scheduled-jobs-panel";
import {
  CONTEXT_BUDGET_PRESETS,
  type ContextBudgetPreset,
} from "@/lib/agents/harness/context-budget";
import {
  AGENT_PERSONAS,
  type AgentPersonaId,
} from "@/lib/agents/harness/personas";

interface SettingsData {
  deepseekApiKey: string;
  hasDeepseekKey: boolean;
  learningMode: boolean;
  theme: "dark" | "light" | "system";
  digestEnabled: boolean;
  briefWebTopics: string;
  autoSync: boolean;
  agentPersona: AgentPersonaId;
  agentCustomInstructions: string;
  agentContextBudget: ContextBudgetPreset;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [briefTopicsInput, setBriefTopicsInput] = useState("");
  const [customInstructionsInput, setCustomInstructionsInput] = useState("");

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setSettings(data);
      setApiKeyInput("");
      setBriefTopicsInput(data.briefWebTopics ?? "");
      setCustomInstructionsInput(data.agentCustomInstructions ?? "");
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }

  async function saveSettings(update: Partial<SettingsData>) {
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(update),
      });
      const data = await res.json();
      setSettings(data);
      setApiKeyInput("");
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-muted rounded" />
        <div className="h-32 bg-muted/50 rounded-xl" />
        <div className="h-32 bg-muted/50 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure your Life OS preferences
          </p>
        </div>
        {saved && (
          <div className="flex items-center gap-1.5 text-xs text-green-500 font-medium">
            <Check className="w-3.5 h-3.5" />
            Saved
          </div>
        )}
      </div>

      {/* API Key */}
      <Section icon={<Key className="w-4 h-4" />} title="AI Provider">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1.5">
              Deepseek API Key
            </label>
            <div className="flex gap-2">
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={
                  settings?.hasDeepseekKey
                    ? "...... (key configured)"
                    : "sk-..."
                }
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 font-mono"
              />
              <button
                onClick={() =>
                  saveSettings({ deepseekApiKey: apiKeyInput as any })
                }
                disabled={!apiKeyInput || saving}
                className="px-4 py-2 text-sm rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              {settings?.hasDeepseekKey
                ? "API key is configured. Enter a new one to update."
                : "Set your Deepseek API key to enable AI tutoring, digests, and flashcard generation."}
            </p>
          </div>
        </div>
      </Section>

      {/* AI Usage */}
      <Section icon={<BarChart3 className="w-4 h-4" />} title="AI Usage">
        <AiUsagePanel />
      </Section>

      {/* Agent harness (Pi-style) */}
      <Section icon={<Brain className="w-4 h-4" />} title="Agent harness">
        <HarnessEditorPanel />
      </Section>

      {/* Agent persona */}
      <Section icon={<Sparkles className="w-4 h-4" />} title="Agent persona">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Behavior style</label>
            <p className="text-xs text-muted-foreground">
              How the Life OS assistant responds in chat and the floating assistant
            </p>
            <select
              value={settings?.agentPersona ?? "default"}
              onChange={(e) =>
                saveSettings({ agentPersona: e.target.value as AgentPersonaId })
              }
              className="w-full text-sm rounded-lg border border-border/50 bg-background px-3 py-2"
            >
              {AGENT_PERSONAS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              {AGENT_PERSONAS.find((p) => p.id === (settings?.agentPersona ?? "default"))
                ?.description}
            </p>
          </div>
          {(settings?.agentPersona ?? "default") === "custom" && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Custom instructions</label>
              <textarea
                value={customInstructionsInput}
                onChange={(e) => setCustomInstructionsInput(e.target.value)}
                onBlur={() => {
                  if (
                    customInstructionsInput !== (settings?.agentCustomInstructions ?? "")
                  ) {
                    void saveSettings({ agentCustomInstructions: customInstructionsInput });
                  }
                }}
                rows={4}
                placeholder="e.g. Always respond in bullet points. Reference my weekly goals."
                className="w-full text-sm rounded-lg border border-border/50 bg-background px-3 py-2 resize-y"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Context budget</label>
            <p className="text-xs text-muted-foreground">
              How much snapshot context and history the harness loads per turn
            </p>
            <select
              value={settings?.agentContextBudget ?? "balanced"}
              onChange={(e) =>
                saveSettings({ agentContextBudget: e.target.value as ContextBudgetPreset })
              }
              className="w-full text-sm rounded-lg border border-border/50 bg-background px-3 py-2"
            >
              {(Object.keys(CONTEXT_BUDGET_PRESETS) as ContextBudgetPreset[]).map((key) => (
                <option key={key} value={key}>
                  {CONTEXT_BUDGET_PRESETS[key].label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Section>

      {/* Scheduled harness jobs */}
      <Section icon={<Bell className="w-4 h-4" />} title="Scheduled harness jobs">
        <ScheduledJobsPanel />
      </Section>

      {/* Features */}
      <Section icon={<Brain className="w-4 h-4" />} title="Features">
        <div className="space-y-4">
          <ToggleRow
            label="Learning Mode"
            description="Index notes into Hindsight memory + Qdrant. Enables Memory search and richer AI recall."
            checked={settings?.learningMode ?? false}
            onChange={(v) => saveSettings({ learningMode: v as any })}
          />
          {settings?.learningMode && (
            <div className="space-y-3">
              <HindsightConnectionTest />
              <p className="text-xs text-muted-foreground pl-1">
                Hindsight UI:{" "}
                <a
                  href="http://localhost:9999"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  localhost:9999
                </a>
              </p>
            </div>
          )}
          <ToggleRow
            label="Daily Brief"
            description="Proactive AI summary on the dashboard — priorities, schedule, memory insights"
            checked={settings?.digestEnabled ?? true}
            onChange={(v) => saveSettings({ digestEnabled: v as boolean })}
          />
          {settings?.digestEnabled && (
            <div className="space-y-1.5 pl-1">
              <label className="text-sm font-medium">Web topics (optional)</label>
              <p className="text-xs text-muted-foreground">
                Comma-separated searches included in your daily brief, e.g. AI research, productivity
              </p>
              <input
                type="text"
                value={briefTopicsInput}
                onChange={(e) => setBriefTopicsInput(e.target.value)}
                onBlur={() => {
                  if (briefTopicsInput !== (settings?.briefWebTopics ?? "")) {
                    void saveSettings({ briefWebTopics: briefTopicsInput });
                  }
                }}
                placeholder="latest AI research papers"
                className="w-full text-sm rounded-lg border border-border/50 bg-background px-3 py-2"
              />
            </div>
          )}
          <ToggleRow
            label="Auto-Sync"
            description="Automatically sync notes to Postgres, Neo4j, and Qdrant on save"
            checked={settings?.autoSync ?? true}
            onChange={(v) => saveSettings({ autoSync: v as any })}
          />
        </div>
      </Section>

      {/* Themes & Profile */}
      <Section icon={<Palette className="w-4 h-4" />} title="Themes & Profile">
        <ThemeSettings embedded />
      </Section>

      {/* About */}
      <Section icon={<Bell className="w-4 h-4" />} title="About">
        <div className="text-sm space-y-1 text-muted-foreground">
          <p>Life OS -- Phase 4</p>
          <p>Next.js 16 . Tailwind v4 . Shadcn UI</p>
          <p>PostgreSQL . Neo4j . Qdrant . Deepseek</p>
        </div>
      </Section>
    </div>
  );
}

// -- Helpers ---------------------------------------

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
    <div className="rounded-2xl glass-panel p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="text-primary">{icon}</div>
        <h2 className="font-semibold text-sm">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-10 h-6 rounded-full transition-colors ${
          checked ? "bg-primary" : "bg-muted"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-background shadow-sm transition-transform ${
            checked ? "translate-x-4" : ""
          }`}
        />
      </button>
    </div>
  );
}
