import { Check, Loader2, AlertCircle } from "lucide-react";
import type { SaveStatus } from "@/hooks/use-debounced-save";
import { cn } from "@/lib/utils";

export function SaveIndicator({
  status,
  className,
}: {
  status: SaveStatus;
  className?: string;
}) {
  if (status === "idle") return null;

  const label =
    status === "pending"
      ? "Unsaved"
      : status === "saving"
        ? "Saving…"
        : status === "saved"
          ? "Saved"
          : "Save failed";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs font-medium",
        status === "error" && "text-destructive",
        status === "saved" && "text-emerald-600 dark:text-emerald-400",
        status === "pending" && "text-muted-foreground",
        status === "saving" && "text-primary",
        className,
      )}
    >
      {status === "saving" && <Loader2 className="w-3 h-3 animate-spin" />}
      {status === "saved" && <Check className="w-3 h-3" />}
      {status === "error" && <AlertCircle className="w-3 h-3" />}
      {label}
    </span>
  );
}
