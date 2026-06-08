"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bot,
  Loader2,
  RefreshCw,
  Wrench,
  BookOpen,
  FileCode,
  Save,
  Package,
  Trash2,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type Catalog = {
  readTools: {
    name: string;
    description: string;
    source: string;
    enabled: boolean;
  }[];
  writeActions: { type: string; enabled: boolean }[];
  extensions: { id: string; filename: string; toolCount: number }[];
  devMode: boolean;
  extensionsEnabled: boolean;
};

type InstalledPackage = {
  id: string;
  type: "npm" | "git";
  source: string;
  installedAt: string;
  path: string;
  version?: string;
};

type HarnessState = {
  catalog: Catalog;
  config: {
    enabledReadTools: string[];
    enabledWriteActions: string[];
    devExtensionsEnabled: boolean;
  };
  extensions: { filename: string; updatedAt: string }[];
  skills: { id: string; name: string; description: string }[];
  packages: InstalledPackage[];
  devMode: boolean;
};

export function HarnessEditorPanel() {
  const [state, setState] = useState<HarnessState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState("");
  const [tab, setTab] = useState<"tools" | "skills" | "packages" | "extensions">("tools");
  const [installSource, setInstallSource] = useState("");
  const [installing, setInstalling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/harness");
      if (res.ok) setState(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleReadTool(name: string) {
    if (!state) return;
    const enabled = state.config.enabledReadTools.includes(name);
    const enabledReadTools = enabled
      ? state.config.enabledReadTools.filter((t) => t !== name)
      : [...state.config.enabledReadTools, name];
    await saveConfig({ ...state.config, enabledReadTools });
  }

  async function toggleWriteAction(type: string) {
    if (!state) return;
    const enabled = state.config.enabledWriteActions.includes(type);
    const enabledWriteActions = enabled
      ? state.config.enabledWriteActions.filter((t) => t !== type)
      : [...state.config.enabledWriteActions, type];
    await saveConfig({ ...state.config, enabledWriteActions });
  }

  async function saveConfig(config: HarnessState["config"]) {
    setSaving(true);
    try {
      const res = await fetch("/api/harness", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (res.ok) {
        const data = await res.json();
        setState((prev) =>
          prev
            ? { ...prev, config: data.config, catalog: data.catalog }
            : prev,
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function reloadRegistry() {
    setReloading(true);
    try {
      const res = await fetch("/api/harness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reload" }),
      });
      if (res.ok) {
        const data = await res.json();
        setState((prev) =>
          prev ? { ...prev, catalog: data.catalog } : prev,
        );
      }
    } finally {
      setReloading(false);
    }
  }

  async function openExtension(filename: string) {
    setSelectedFile(filename);
    const res = await fetch(`/api/harness/extensions?file=${encodeURIComponent(filename)}`);
    if (res.ok) {
      const data = await res.json();
      setFileContent(data.content ?? "");
    }
    setTab("extensions");
  }

  async function saveExtension() {
    if (!selectedFile || !state?.devMode) return;
    setSaving(true);
    try {
      const res = await fetch("/api/harness/extensions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: selectedFile, content: fileContent }),
      });
      if (res.ok) {
        const data = await res.json();
        setState((prev) =>
          prev ? { ...prev, catalog: data.catalog } : prev,
        );
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function installPackage() {
    if (!installSource.trim()) return;
    setInstalling(true);
    try {
      const res = await fetch("/api/harness/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "install", source: installSource.trim() }),
      });
      if (res.ok) {
        setInstallSource("");
        await load();
      }
    } finally {
      setInstalling(false);
    }
  }

  async function uninstallPackage(id: string) {
    setInstalling(true);
    try {
      const res = await fetch("/api/harness/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "uninstall", id }),
      });
      if (res.ok) await load();
    } finally {
      setInstalling(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!state) {
    return (
      <p className="text-sm text-muted-foreground">Could not load harness config.</p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-primary" />
          <div>
            <h2 className="font-semibold">Agent harness</h2>
            <p className="text-xs text-muted-foreground">
              Pi-style tool registry — {state.devMode ? "dev mode" : "production (read-only extensions)"}
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={reloading}
          onClick={() => void reloadRegistry()}
        >
          <RefreshCw className={`w-4 h-4 mr-1.5 ${reloading ? "animate-spin" : ""}`} />
          Reload tools
        </Button>
      </div>

      <div className="flex gap-1 border-b border-border/50 pb-1">
        {(
          [
            ["tools", Wrench, "Tools"],
            ["skills", BookOpen, "Skills"],
            ["packages", Package, "Packages"],
            ["extensions", FileCode, "Extensions"],
          ] as const
        ).map(([key, Icon, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-colors ${
              tab === key
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === "tools" && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-border/50 p-4 space-y-2">
            <h3 className="text-sm font-medium">Read tools</h3>
            <ul className="space-y-1.5 max-h-64 overflow-y-auto scrollbar-thin">
              {state.catalog.readTools.map((tool) => (
                <li key={tool.name} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={tool.enabled}
                    onChange={() => void toggleReadTool(tool.name)}
                    className="mt-1 rounded"
                  />
                  <div>
                    <span className="font-mono text-xs">{tool.name}</span>
                    {tool.source === "extension" && (
                      <span className="ml-1 text-[10px] text-primary">ext</span>
                    )}
                    <p className="text-xs text-muted-foreground">{tool.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-border/50 p-4 space-y-2">
            <h3 className="text-sm font-medium">Write actions (approval required)</h3>
            <ul className="space-y-1.5 max-h-64 overflow-y-auto scrollbar-thin">
              {state.catalog.writeActions.map((action) => (
                <li key={action.type} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={action.enabled}
                    onChange={() => void toggleWriteAction(action.type)}
                    className="rounded"
                  />
                  <span className="font-mono text-xs">{action.type}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {tab === "skills" && (
        <ul className="space-y-2">
          {state.skills.length === 0 ? (
            <p className="text-sm text-muted-foreground">No skills in .agents/skills/</p>
          ) : (
            state.skills.map((skill) => (
              <li
                key={skill.id}
                className="rounded-lg border border-border/50 p-3 text-sm"
              >
                <p className="font-medium">{skill.name}</p>
                <p className="text-xs text-muted-foreground font-mono">{skill.id}</p>
                <p className="text-xs text-muted-foreground mt-1">{skill.description}</p>
              </li>
            ))
          )}
        </ul>
      )}

      {tab === "packages" && (
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            Pi-style install — skills from npm, git, or GitHub into{" "}
            <code className="font-mono">.agents/skills/</code>
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={installSource}
              onChange={(e) => setInstallSource(e.target.value)}
              placeholder="github:owner/repo · git:URL · npm:package"
              className="flex-1 min-w-[200px] text-sm rounded-lg border border-border/50 bg-background px-3 py-2"
            />
            <Button
              type="button"
              size="sm"
              disabled={installing || !installSource.trim()}
              onClick={() => void installPackage()}
            >
              {installing ? (
                <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
              ) : (
                <Download className="w-4 h-4 mr-1.5" />
              )}
              Install
            </Button>
          </div>
          <ul className="space-y-2">
            {state.packages.length === 0 ? (
              <p className="text-sm text-muted-foreground">No harness-installed packages yet.</p>
            ) : (
              state.packages.map((pkg) => (
                <li
                  key={pkg.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border/50 p-3 text-sm"
                >
                  <div>
                    <p className="font-medium font-mono text-xs">{pkg.id}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {pkg.type} · {pkg.source}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {pkg.path} · {new Date(pkg.installedAt).toLocaleString()}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-destructive shrink-0"
                    disabled={installing}
                    onClick={() => void uninstallPackage(pkg.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}

      {tab === "extensions" && (
        <div className="space-y-3">
          {!state.devMode && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              Extension editing is dev-only. Run npm run dev to modify tools.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {state.extensions.map((ext) => (
              <button
                key={ext.filename}
                type="button"
                onClick={() => void openExtension(ext.filename)}
                className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                  selectedFile === ext.filename
                    ? "border-primary bg-primary/10"
                    : "border-border/50 hover:bg-muted/40"
                }`}
              >
                {ext.filename}
              </button>
            ))}
          </div>
          {selectedFile && (
            <div className="space-y-2">
              <textarea
                value={fileContent}
                onChange={(e) => setFileContent(e.target.value)}
                readOnly={!state.devMode}
                rows={16}
                className="w-full font-mono text-xs rounded-lg border border-border/50 bg-background p-3 resize-y"
                spellCheck={false}
              />
              {state.devMode && (
                <Button
                  type="button"
                  size="sm"
                  disabled={saving}
                  onClick={() => void saveExtension()}
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                  ) : (
                    <Save className="w-4 h-4 mr-1.5" />
                  )}
                  Save extension
                </Button>
              )}
            </div>
          )}
          {state.catalog.extensions.length > 0 && (
            <p className="text-xs text-muted-foreground">
              Loaded: {state.catalog.extensions.map((e) => `${e.id} (${e.toolCount} tools)`).join(", ")}
            </p>
          )}
        </div>
      )}

      {saving && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <Loader2 className="w-3 h-3 animate-spin" /> Saving…
        </p>
      )}
    </div>
  );
}
