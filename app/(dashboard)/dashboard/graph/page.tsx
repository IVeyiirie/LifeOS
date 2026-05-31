import Link from "next/link";
import { ArrowLeft, Network } from "lucide-react";
import ForceGraph from "@/components/graph/force-graph";

export default function GraphPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg hover:bg-muted/60 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Network className="w-5 h-5 text-primary" />
              <h1 className="text-2xl font-bold tracking-tight">
                Knowledge Graph
              </h1>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Visualize connections between your notes and habits
            </p>
          </div>
        </div>
      </div>

      {/* Graph */}
      <ForceGraph />
    </div>
  );
}
