"use client";

import { Plus, Trash2, Code } from "lucide-react";

type ActionType =
  | "create_note"
  | "send_notification"
  | "run_script"
  | "call_api"
  | "generate_flashcards";

export interface ActionConfig {
  type: ActionType;
  [key: string]: unknown;
}

interface ActionBuilderProps {
  actions: ActionConfig[];
  onChange: (actions: ActionConfig[]) => void;
}

const ACTION_TYPES: Array<{
  value: ActionType;
  label: string;
  description: string;
}> = [
  { value: "create_note", label: "Create Note", description: "Create a new note from title and content" },
  { value: "send_notification", label: "Send Notification", description: "Show a push notification" },
  { value: "run_script", label: "Run Script", description: "Execute custom JavaScript" },
  { value: "call_api", label: "Call API", description: "Make an HTTP request" },
  { value: "generate_flashcards", label: "Generate Flashcards", description: "Auto-generate flashcards from a note" },
];

function defaultAction(type: ActionType): ActionConfig {
  switch (type) {
    case "create_note":
      return { type, title: "", content: "", templateId: "" };
    case "send_notification":
      return { type, title: "", body: "" };
    case "run_script":
      return { type, script: "" };
    case "call_api":
      return { type, url: "", method: "POST", headers: {}, body: "" };
    case "generate_flashcards":
      return { type, sourceNoteSlug: "", count: 5 };
  }
}

function isEmptyAction(action: ActionConfig): boolean {
  switch (action.type) {
    case "create_note":
      return !action.title;
    case "send_notification":
      return !action.title || !action.body;
    case "run_script":
      return !action.script;
    case "call_api":
      return !action.url;
    case "generate_flashcards":
      return false;
  }
}

// ── Action Form Renderer ──────────────────────────────────────────

function ActionForm({
  action,
  onChange,
}: {
  action: ActionConfig;
  onChange: (updated: ActionConfig) => void;
}) {
  function setField(key: string, value: unknown) {
    onChange({ ...action, [key]: value });
  }

  switch (action.type) {
    case "create_note":
      return (
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Title
            </label>
            <input
              type="text"
              value={String(action.title ?? "")}
              onChange={(e) => setField("title", e.target.value)}
              placeholder="Note title"
              className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Content
            </label>
            <textarea
              value={String(action.content ?? "")}
              onChange={(e) => setField("content", e.target.value)}
              placeholder="Markdown content (optional)"
              rows={3}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Template ID (optional)
            </label>
            <input
              type="text"
              value={String(action.templateId ?? "")}
              onChange={(e) => setField("templateId", e.target.value)}
              placeholder="daily-journal, meeting-notes, ..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
      );

    case "send_notification":
      return (
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Title
            </label>
            <input
              type="text"
              value={String(action.title ?? "")}
              onChange={(e) => setField("title", e.target.value)}
              placeholder="Notification title"
              className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Body
            </label>
            <textarea
              value={String(action.body ?? "")}
              onChange={(e) => setField("body", e.target.value)}
              placeholder="Notification body text"
              rows={2}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>
        </div>
      );

    case "run_script":
      return (
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground block mb-1">
            JavaScript Code
          </label>
          <textarea
            value={String(action.script ?? "")}
            onChange={(e) => setField("script", e.target.value)}
            placeholder={`// Available: rule, context\nconsole.log("Hello from automation!");`}
            rows={6}
            className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
          />
          <p className="text-xs text-muted-foreground">
            The script runs in a sandboxed Function. Available variables:{" "}
            <code className="text-primary">rule</code>,{" "}
            <code className="text-primary">context</code>.
          </p>
        </div>
      );

    case "call_api":
      return (
        <div className="space-y-3">
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs font-medium text-muted-foreground block mb-1">
                URL
              </label>
              <input
                type="url"
                value={String(action.url ?? "")}
                onChange={(e) => setField("url", e.target.value)}
                placeholder="https://api.example.com/webhook"
                className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1">
                Method
              </label>
              <select
                value={String(action.method ?? "POST")}
                onChange={(e) => setField("method", e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Body (JSON, optional)
            </label>
            <textarea
              value={String(action.body ?? "")}
              onChange={(e) => setField("body", e.target.value)}
              placeholder='{"key": "value"}'
              rows={3}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>
        </div>
      );

    case "generate_flashcards":
      return (
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Source Note Slug (optional)
            </label>
            <input
              type="text"
              value={String(action.sourceNoteSlug ?? "")}
              onChange={(e) => setField("sourceNoteSlug", e.target.value)}
              placeholder="my-awesome-note"
              className="w-full px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Leave empty to use the most recent note.
            </p>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1">
              Card Count
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={Number(action.count ?? 5)}
              onChange={(e) => setField("count", parseInt(e.target.value, 10) || 5)}
              className="w-24 px-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
      );

    default:
      return null;
  }
}

// ── Main Component ────────────────────────────────────────────────

export default function ActionBuilder({ actions, onChange }: ActionBuilderProps) {
  function addAction(type: ActionType) {
    onChange([...actions, defaultAction(type)]);
  }

  function removeAction(index: number) {
    onChange(actions.filter((_, i) => i !== index));
  }

  function updateAction(index: number, updated: ActionConfig) {
    const next = [...actions];
    next[index] = updated;
    onChange(next);
  }

  return (
    <div className="space-y-4">
      {actions.length === 0 && (
        <div className="rounded-lg border border-dashed border-border/50 p-6 text-center">
          <Code className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No actions yet. Add one below.</p>
        </div>
      )}

      {/* Existing actions */}
      {actions.map((action, index) => (
        <div
          key={index}
          className="rounded-xl border border-border/50 bg-card/50 p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-mono bg-muted px-1.5 py-0.5 rounded">
                {index + 1}
              </span>
              <span className="text-sm font-medium capitalize">
                {action.type.replace(/_/g, " ")}
              </span>
              {isEmptyAction(action) && (
                <span className="text-xs text-warning">(incomplete)</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeAction(index)}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
              title="Remove action"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <ActionForm
            action={action}
            onChange={(updated) => updateAction(index, updated)}
          />
        </div>
      ))}

      {/* Add action button */}
      <div className="flex flex-wrap gap-2">
        {ACTION_TYPES.map((at) => (
          <button
            key={at.value}
            type="button"
            onClick={() => addAction(at.value)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border/50 text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          >
            <Plus className="w-3 h-3" />
            {at.label}
          </button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Actions run sequentially in the order shown above. Each action awaits the
        previous one before starting.
      </p>
    </div>
  );
}
