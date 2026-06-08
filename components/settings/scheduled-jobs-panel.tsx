"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type ScheduledJob = {
  id: string;
  name: string;
  schedule: string;
  prompt: string;
  enabled: boolean;
  lastRunAt?: string;
};

export function ScheduledJobsPanel() {
  const [jobs, setJobs] = useState<ScheduledJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState({
    name: "",
    schedule: "0 8 * * *",
    prompt: "Morning check-in for {{date}}: summarize priorities and habits.",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/harness/jobs");
      if (res.ok) {
        const data = await res.json();
        setJobs(data.jobs ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function addJob() {
    if (!draft.name.trim() || !draft.prompt.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/harness/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        setDraft({
          name: "",
          schedule: "0 8 * * *",
          prompt: "Morning check-in for {{date}}: summarize priorities and habits.",
        });
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleJob(job: ScheduledJob) {
    await fetch("/api/harness/jobs", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: job.id, enabled: !job.enabled }),
    });
    await load();
  }

  async function deleteJob(id: string) {
    await fetch(`/api/harness/jobs?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await load();
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading scheduled jobs…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Recurring harness prompts (cron). Results appear as notifications. Requires{" "}
        <code className="text-xs">npm run worker</code>.
      </p>

      <div className="space-y-2">
        {jobs.length === 0 && (
          <p className="text-xs text-muted-foreground">No scheduled jobs yet.</p>
        )}
        {jobs.map((job) => (
          <div
            key={job.id}
            className="flex items-start gap-2 rounded-lg border border-border/50 p-3 text-sm"
          >
            <Clock className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="font-medium">{job.name}</div>
              <div className="text-xs text-muted-foreground font-mono">{job.schedule}</div>
              <div className="text-xs mt-1 line-clamp-2">{job.prompt}</div>
              {job.lastRunAt && (
                <div className="text-[10px] text-muted-foreground mt-1">
                  Last run: {new Date(job.lastRunAt).toLocaleString()}
                </div>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={() => toggleJob(job)}>
              {job.enabled ? "On" : "Off"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => deleteJob(job.id)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-border/50 p-3 space-y-2">
        <div className="text-xs font-medium">Add job</div>
        <input
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          placeholder="Job name"
          className="w-full px-2 py-1.5 text-sm rounded border border-border/50 bg-background"
        />
        <input
          value={draft.schedule}
          onChange={(e) => setDraft((d) => ({ ...d, schedule: e.target.value }))}
          placeholder="Cron (min hour dom month dow)"
          className="w-full px-2 py-1.5 text-sm font-mono rounded border border-border/50 bg-background"
        />
        <textarea
          value={draft.prompt}
          onChange={(e) => setDraft((d) => ({ ...d, prompt: e.target.value }))}
          placeholder="Prompt template ({{date}} supported)"
          rows={3}
          className="w-full px-2 py-1.5 text-sm rounded border border-border/50 bg-background resize-y"
        />
        <Button size="sm" onClick={addJob} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          <span className="ml-1.5">Add job</span>
        </Button>
      </div>
    </div>
  );
}
