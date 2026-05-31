"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Maximize2, Minimize2 } from "lucide-react";
import type { GraphData, GraphNode } from "@/lib/graph";

export default function ForceGraph() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const graphRef = useRef<any>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

  // Load graph data
  useEffect(() => {
    fetch("/api/graph")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load graph");
        return res.json();
      })
      .then((data: GraphData) => {
        setGraphData(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  // Update dimensions on resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setDimensions({ width: rect.width, height: Math.max(rect.height, 500) });
      }
    };

    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Dynamically import and render ForceGraph2D
  useEffect(() => {
    if (!graphData || !containerRef.current || graphRef.current) return;

    let cleanup: (() => void) | undefined;

    const initGraph = async () => {
      try {
        const ForceGraph2DModule = await import("react-force-graph-2d");
        const ForceGraph2D = ForceGraph2DModule.default;

        const el = document.createElement("div");
        containerRef.current?.appendChild(el);

        const GraphComponent = ForceGraph2D as any;

        // We use a simple approach: render via ReactDOM at the element
        const ReactDOM = await import("react-dom/client");
        const root = ReactDOM.createRoot(el);

        root.render(
          <GraphComponent
            ref={(ref: any) => { graphRef.current = ref; }}
            graphData={graphData}
            width={dimensions.width}
            height={dimensions.height}
            nodeLabel="label"
            nodeColor={(node: GraphNode) =>
              node.type === "habit" ? "#22c55e" : "#8b5cf6"
            }
            nodeVal={(node: GraphNode) => (node.type === "habit" ? 8 : 6)}
            linkColor={() => "rgba(139, 92, 246, 0.2)"}
            linkWidth={1}
            linkDirectionalParticles={1}
            linkDirectionalParticleSpeed={0.005}
            backgroundColor="transparent"
            onNodeClick={(node: GraphNode) => {
              const path = node.type === "habit" ? "/dashboard/habits" : `/dashboard/notes/${node.id}`;
              router.push(path);
            }}
            warmupTicks={100}
            cooldownTicks={0}
            d3AlphaDecay={0.02}
            d3VelocityDecay={0.3}
          />,
        );

        cleanup = () => {
          root.unmount();
          el.remove();
        };
      } catch (err) {
        console.error("Failed to load ForceGraph2D:", err);
      }
    };

    initGraph();

    return () => {
      cleanup?.();
    };
  }, [graphData, dimensions, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Loading graph...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center">
          <p className="text-sm text-destructive mb-2">Failed to load graph</p>
          <p className="text-xs text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  if (!graphData || graphData.nodes.length === 0) {
    return (
      <div className="flex items-center justify-center h-[60vh] rounded-xl border border-dashed border-border/60">
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-1">No graph data yet</p>
          <p className="text-xs text-muted-foreground/60">
            Create notes with [[wikilinks]] to populate the graph
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative rounded-xl border border-border/50 overflow-hidden ${
        fullscreen ? "fixed inset-4 z-50 bg-background" : "h-[60vh]"
      }`}
      style={
        fullscreen
          ? { width: "calc(100vw - 32px)", height: "calc(100vh - 32px)" }
          : undefined
      }
    >
      {/* Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
        <button
          onClick={() => setFullscreen(!fullscreen)}
          className="p-2 rounded-lg bg-background/80 backdrop-blur-sm border border-border/50 text-muted-foreground hover:text-foreground transition-colors"
          title={fullscreen ? "Exit fullscreen" : "Fullscreen"}
        >
          {fullscreen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 z-10 flex items-center gap-4 px-3 py-2 rounded-lg bg-background/80 backdrop-blur-sm border border-border/50 text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#8b5cf6]" />
          Notes
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#22c55e]" />
          Habits
        </div>
      </div>

      {/* The graph will be injected here */}
    </div>
  );
}
