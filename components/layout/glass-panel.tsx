import { cn } from "@/lib/utils";

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingMap = {
  none: "",
  sm: "p-3",
  md: "p-5",
  lg: "p-8",
};

export default function GlassPanel({
  children,
  className,
  hover = false,
  padding = "md",
}: GlassPanelProps) {
  return (
    <div
      className={cn(
        "glass-panel rounded-2xl",
        paddingMap[padding],
        hover && "glass-panel-hover",
        className,
      )}
    >
      {children}
    </div>
  );
}
