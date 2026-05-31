import { getHealthReport } from "@/lib/health";
import { CheckCircle2, XCircle, MinusCircle, Loader2 } from "lucide-react";

function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case "up":
      return <CheckCircle2 className="w-4 h-4 text-success" />;
    case "skipped":
      return <MinusCircle className="w-4 h-4 text-muted-foreground" />;
    case "down":
      return <XCircle className="w-4 h-4 text-destructive" />;
    default:
      return <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />;
  }
}

const serviceLabels: Record<string, string> = {
  filesystem: "Notes Storage",
  postgres: "PostgreSQL",
  neo4j: "Neo4j Graph",
  qdrant: "Qdrant Vector DB",
  hindsight: "Hindsight Memory",
};

export default async function HealthStatusCards() {
  const report = await getHealthReport();

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {Object.entries(report.checks).map(([name, check]) => (
        <div
          key={name}
          className={`p-4 rounded-xl border transition-all duration-200 ${
            check.status === "up"
              ? "border-success/20 bg-success/5"
              : check.status === "skipped"
                ? "border-muted-foreground/10 bg-muted/20"
                : "border-destructive/20 bg-destructive/5"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              {serviceLabels[name] ?? name}
            </span>
            <StatusIcon status={check.status} />
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
            {check.message ?? check.status}
          </p>
        </div>
      ))}
    </div>
  );
}
