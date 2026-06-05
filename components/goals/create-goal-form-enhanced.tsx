"use client";

import { useEffect, useState } from "react";

export default function CreateGoalFormEnhanced() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [linkedHabits, setLinkedHabits] = useState<string[]>([]);
  const [habits, setHabits] = useState<{ slug: string; title: string; icon: string }[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/habits")
      .then((r) => r.json())
      .then((d) => setHabits(d.habits ?? []));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        targetDate: targetDate || undefined,
        linkedHabits,
      }),
    });
    if (res.ok) window.location.href = "/dashboard/goals";
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
      <div>
        <label className="text-sm font-medium block mb-1.5">Title</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-border/50 bg-background/50 text-sm"
          placeholder="Run a marathon"
          required
        />
      </div>
      <div>
        <label className="text-sm font-medium block mb-1.5">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 rounded-lg border border-border/50 bg-background/50 text-sm"
        />
      </div>
      <div>
        <label className="text-sm font-medium block mb-1.5">Target date</label>
        <input
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-border/50 bg-background/50 text-sm"
        />
      </div>
      {habits.length > 0 && (
        <div>
          <label className="text-sm font-medium block mb-2">Link habits</label>
          <div className="flex flex-wrap gap-2">
            {habits.map((h) => (
              <button
                key={h.slug}
                type="button"
                onClick={() =>
                  setLinkedHabits((prev) =>
                    prev.includes(h.slug)
                      ? prev.filter((s) => s !== h.slug)
                      : [...prev, h.slug],
                  )
                }
                className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                  linkedHabits.includes(h.slug)
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border/50"
                }`}
              >
                {h.icon} {h.title}
              </button>
            ))}
          </div>
        </div>
      )}
      <button
        type="submit"
        disabled={saving}
        className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50"
      >
        {saving ? "Creating..." : "Create Goal"}
      </button>
    </form>
  );
}
