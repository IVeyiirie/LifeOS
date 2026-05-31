"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { Search, GitFork, Loader2, Target } from "lucide-react";

interface GraphNode {
  id: string;
  label: string;
  type: "note" | "habit";
}

interface GraphLink {
  source: string;
  target: string;
  label?: string;
}

interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

// Simple force-directed layout (no D3 dependency)
function computeLayout(
  nodes: GraphNode[],
  links: GraphLink[],
  width: number,
  height: number,
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  const centerX = width / 2;
  const centerY = height / 2;

  if (nodes.length === 0) return positions;

  // Initialize random positions
  for (const node of nodes) {
    positions.set(node.id, {
      x: centerX + (Math.random() - 0.5) * width * 0.6,
      y: centerY + (Math.random() - 0.5) * height * 0.6,
    });
  }

  // Simple force simulation (a few iterations)
  const iterations = 100;
  const repulsion = 5000;
  const attraction = 0.01;
  const damping = 0.9;

  for (let iter = 0; iter < iterations; iter++) {
    const forces = new Map<string, { fx: number; fy: number }>();
    for (const n of nodes) forces.set(n.id, { fx: 0, fy: 0 });

    // Repulsion between all nodes
    for (let i = 0; i < nodes.length; i++) {
      const aNode = nodes[i]!;
      for (let j = i + 1; j < nodes.length; j++) {
        const bNode = nodes[j]!;
        const a = positions.get(aNode.id)!;
        const b = positions.get(bNode.id)!;
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = repulsion / (dist * dist);
        dx = (dx / dist) * force * damping;
        dy = (dy / dist) * force * damping;
        forces.get(aNode.id)!.fx += dx;
        forces.get(aNode.id)!.fy += dy;
        forces.get(bNode.id)!.fx -= dx;
        forces.get(bNode.id)!.fy -= dy;
      }
    }

    // Attraction along edges
    for (const link of links) {
      const s = positions.get(link.source);
      const t = positions.get(link.target);
      if (!s || !t) continue;
      let dx = t.x - s.x;
      let dy = t.y - s.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      dx *= attraction * damping;
      dy *= attraction * damping;
      forces.get(link.source)!.fx += dx;
      forces.get(link.source)!.fy += dy;
      forces.get(link.target)!.fx -= dx;
      forces.get(link.target)!.fy -= dy;
    }

    // Center gravity
    for (const n of nodes) {
      const pos = positions.get(n.id)!;
      const f = forces.get(n.id)!;
      pos.x += f.fx + (centerX - pos.x) * 0.001;
      pos.y += f.fy + (centerY - pos.y) * 0.001;
      // Clamp to bounds
      pos.x = Math.max(20, Math.min(width - 20, pos.x));
      pos.y = Math.max(20, Math.min(height - 20, pos.y));
    }
  }

  return positions;
}

export default function ForceGraph() {
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [positions, setPositions] = useState<
    Map<string, { x: number; y: number }>
  >(new Map());
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GraphNode[]>([]);
  const [pathMode, setPathMode] = useState(false);
  const [pathFrom, setPathFrom] = useState("");
  const [pathTo, setPathTo] = useState("");
  const [pathData, setPathData] = useState<GraphData | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ width: 800, height: 600 });

  // Fetch full graph on mount
  useEffect(() => {
    fetchGraph();
  }, []);

  // Update dimensions on resize
  useEffect(() => {
    const updateDims = () => {
      if (containerRef.current) {
        setDims({
          width: containerRef.current.clientWidth,
          height: Math.max(400, containerRef.current.clientHeight),
        });
      }
    };
    updateDims();
    window.addEventListener("resize", updateDims);
    return () => window.removeEventListener("resize", updateDims);
  }, []);

  // Recompute layout when graph data or dimensions change
  useEffect(() => {
    if (graphData && dims.width > 0) {
      const timer = setTimeout(() => {
        setPositions(
          computeLayout(
            graphData.nodes,
            graphData.links,
            dims.width,
            dims.height,
          ),
        );
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [graphData, dims]);

  async function fetchGraph() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/graph");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setGraphData(data);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to load graph",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(q: string) {
    setSearchQuery(q);
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await fetch(
        `/api/graph/search?q=${encodeURIComponent(q)}`,
      );
      const data = await res.json();
      setSearchResults(data.nodes ?? []);
    } catch {
      setSearchResults([]);
    }
  }

  async function handlePathFind() {
    if (!pathFrom || !pathTo) return;
    try {
      const res = await fetch(
        `/api/graph/path?from=${encodeURIComponent(pathFrom)}&to=${encodeURIComponent(pathTo)}`,
      );
      const data = await res.json();
      if (data.path) {
        setPathData(data.path);
        setPositions(
          computeLayout(
            data.path.nodes,
            data.path.links,
            dims.width,
            dims.height,
          ),
        );
      }
    } catch {
      // ignore
    }
  }

  function resetGraph() {
    setPathData(null);
    setPathMode(false);
    setPathFrom("");
    setPathTo("");
    setSearchQuery("");
    setSearchResults([]);
    setSelectedNode(null);
    fetchGraph();
  }

  const displayData = pathData ?? graphData;
  const nodeColor = (type: string) =>
    type === "habit" ? "#8B5CF6" : "#3B82F6";
  const nodeSize = (type: string) => (type === "habit" ? 8 : 6);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search nodes..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border/50 bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          {searchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 rounded-lg border border-border/50 bg-card shadow-lg z-10 max-h-48 overflow-y-auto">
              {searchResults.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    setSelectedNode(n.id);
                    setSearchQuery(n.label);
                    setSearchResults([]);
                  }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-muted/60 transition-colors flex items-center gap-2"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${n.type === "habit" ? "bg-purple-500" : "bg-blue-500"}`}
                  />
                  {n.label}
                  <span className="text-xs text-muted-foreground ml-auto">
                    {n.type}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Path find toggle */}
        <button
          onClick={() => setPathMode(!pathMode)}
          className={`flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border transition-colors ${
            pathMode
              ? "bg-primary/10 border-primary/30 text-primary"
              : "border-border/50 text-muted-foreground hover:text-foreground"
          }`}
        >
          <GitFork className="w-4 h-4" />
          Path
        </button>

        {/* Reset */}
        <button
          onClick={resetGraph}
          className="px-3 py-2 text-xs rounded-lg border border-border/50 text-muted-foreground hover:text-foreground transition-colors"
        >
          Reset
        </button>
      </div>

      {/* Path find inputs */}
      {pathMode && (
        <div className="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-muted/30">
          <input
            type="text"
            value={pathFrom}
            onChange={(e) => setPathFrom(e.target.value)}
            placeholder="From node..."
            className="flex-1 min-w-[120px] px-3 py-1.5 text-sm rounded-lg border border-border/50 bg-background focus:outline-none"
          />
          <Target className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            type="text"
            value={pathTo}
            onChange={(e) => setPathTo(e.target.value)}
            placeholder="To node..."
            className="flex-1 min-w-[120px] px-3 py-1.5 text-sm rounded-lg border border-border/50 bg-background focus:outline-none"
          />
          <button
            onClick={handlePathFind}
            disabled={!pathFrom || !pathTo}
            className="px-3 py-1.5 text-sm rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            Find Path
          </button>
        </div>
      )}

      {/* Graph canvas */}
      <div
        ref={containerRef}
        className="relative rounded-xl border border-border/50 bg-card/50 overflow-hidden"
        style={{
          height: "calc(100vh - 280px)",
          minHeight: "400px",
        }}
      >
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {!loading && !error && displayData && (
          <svg
            width={dims.width}
            height={dims.height}
            className="w-full h-full"
          >
            {/* Links */}
            {displayData.links.map((link, i) => {
              const s = positions.get(link.source);
              const t = positions.get(link.target);
              if (!s || !t) return null;
              const isHighlighted =
                selectedNode &&
                (link.source === selectedNode ||
                  link.target === selectedNode);
              return (
                <line
                  key={`link-${i}`}
                  x1={s.x}
                  y1={s.y}
                  x2={t.x}
                  y2={t.y}
                  stroke={isHighlighted ? "#8B5CF6" : "currentColor"}
                  strokeOpacity={isHighlighted ? 0.6 : 0.15}
                  strokeWidth={isHighlighted ? 2 : 1}
                />
              );
            })}

            {/* Nodes */}
            {displayData.nodes.map((node) => {
              const pos = positions.get(node.id);
              if (!pos) return null;
              const isSelected = selectedNode === node.id;
              const r = nodeSize(node.type);

              return (
                <g
                  key={node.id}
                  onClick={() =>
                    setSelectedNode(isSelected ? null : node.id)
                  }
                  style={{ cursor: "pointer" }}
                >
                  {/* Glow for selected */}
                  {isSelected && (
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={r + 8}
                      fill="none"
                      stroke="#8B5CF6"
                      strokeWidth={2}
                      opacity={0.4}
                    />
                  )}
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={r}
                    fill={nodeColor(node.type)}
                    stroke="currentColor"
                    strokeWidth={1}
                    opacity={isSelected ? 1 : 0.8}
                  />
                  <text
                    x={pos.x}
                    y={pos.y + r + 14}
                    textAnchor="middle"
                    fontSize={10}
                    fill="currentColor"
                    opacity={0.8}
                  >
                    {node.label.length > 20
                      ? node.label.slice(0, 20) + "..."
                      : node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        )}

        {!loading && !error && !displayData && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-sm text-muted-foreground">
              Enable Neo4j to see the knowledge graph.
            </p>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
          Notes
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
          Habits
        </div>
        {displayData && (
          <span className="ml-auto">
            {displayData.nodes.length} nodes &middot;{" "}
            {displayData.links.length} links
          </span>
        )}
      </div>
    </div>
  );
}
