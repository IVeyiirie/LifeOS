import { BarChart3 } from "lucide-react";
import { getInsights } from "@/lib/insights";
import InsightsDashboard from "@/components/insights/insights-dashboard";

export default async function InsightsPage() {
  const data = await getInsights();

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <BarChart3 className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Insights</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Analytics across habits, notes, goals, and mood
        </p>
      </div>
      <InsightsDashboard data={data} />
    </div>
  );
}
