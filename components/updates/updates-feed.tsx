import { Sparkles, Wrench, Bug } from "lucide-react";
import GlassPanel from "@/components/layout/glass-panel";
import type { AppUpdate, UpdateTag } from "@/lib/updates/types";

const TAG_META: Record<
  UpdateTag,
  { label: string; icon: typeof Sparkles; className: string }
> = {
  feature: {
    label: "New",
    icon: Sparkles,
    className: "bg-primary/15 text-primary border-primary/20",
  },
  improvement: {
    label: "Improved",
    icon: Wrench,
    className: "bg-info/15 text-info border-info/20",
  },
  fix: {
    label: "Fixed",
    icon: Bug,
    className: "bg-success/15 text-success border-success/20",
  },
};

function formatDate(iso: string): string {
  return new Date(iso + "T12:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export default function UpdatesFeed({ updates }: { updates: AppUpdate[] }) {
  if (updates.length === 0) {
    return (
      <GlassPanel className="text-center py-16">
        <p className="text-sm text-muted-foreground">No updates yet.</p>
      </GlassPanel>
    );
  }

  return (
    <div className="space-y-5 max-w-3xl">
      {updates.map((update, index) => (
        <GlassPanel key={update.id} padding="md" className="relative">
          {index === 0 && (
            <span className="absolute top-5 right-5 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary">
              Latest
            </span>
          )}
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-2 pr-16">
            <h2 className="text-lg font-semibold tracking-tight">{update.title}</h2>
            {update.version && (
              <span className="text-xs font-mono text-muted-foreground px-2 py-0.5 rounded-md bg-muted/50">
                v{update.version}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mb-3">{formatDate(update.date)}</p>
          <p className="text-sm text-muted-foreground leading-relaxed mb-4">{update.summary}</p>
          <ul className="space-y-2.5">
            {update.items.map((item, i) => {
              const meta = TAG_META[item.tag];
              const Icon = meta.icon;
              return (
                <li
                  key={i}
                  className="flex items-start gap-3 text-sm leading-relaxed"
                >
                  <span
                    className={`inline-flex items-center gap-1 shrink-0 mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-medium border ${meta.className}`}
                  >
                    <Icon className="w-3 h-3" />
                    {meta.label}
                  </span>
                  <span className="text-foreground/90">{item.text}</span>
                </li>
              );
            })}
          </ul>
        </GlassPanel>
      ))}
    </div>
  );
}
