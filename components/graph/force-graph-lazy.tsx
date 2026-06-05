"use client";

import dynamic from "next/dynamic";
import { GraphSkeleton } from "@/components/layout/page-skeletons";

const ForceGraph = dynamic(() => import("@/components/graph/force-graph"), {
  loading: () => <GraphSkeleton />,
  ssr: false,
});

export default function ForceGraphLazy() {
  return <ForceGraph />;
}
