import { cn } from "@/lib/utils";

function Shimmer({ className }: { className?: string }) {
  return <div className={cn("rounded-lg bg-muted/50 animate-pulse", className)} />;
}

export function DashboardPageSkeleton() {
  return (
    <div className="space-y-8 animate-fade-in" aria-busy aria-label="Loading page">
      <div className="space-y-2">
        <Shimmer className="h-9 w-64" />
        <Shimmer className="h-4 w-48" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Shimmer key={i} className="h-24 rounded-2xl" />
        ))}
      </div>

      <Shimmer className="h-40 rounded-2xl" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Shimmer className="h-52 rounded-2xl" />
        <Shimmer className="h-52 rounded-2xl" />
      </div>
    </div>
  );
}

export function EditorSkeleton() {
  return (
    <div className="space-y-3 animate-fade-in" aria-busy aria-label="Loading editor">
      <Shimmer className="h-10 w-full rounded-xl" />
      <Shimmer className="h-[min(60vh,520px)] w-full rounded-xl" />
    </div>
  );
}

export function GraphSkeleton() {
  return (
    <div
      className="glass-panel rounded-2xl h-[min(70vh,560px)] animate-fade-in flex items-center justify-center"
      aria-busy
      aria-label="Loading graph"
    >
      <div className="flex flex-col items-center gap-3 text-muted-foreground">
        <div className="w-12 h-12 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
        <p className="text-sm">Loading graph…</p>
      </div>
    </div>
  );
}
