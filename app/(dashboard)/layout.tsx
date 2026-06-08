import { AnimatedBackground } from "@/components/layout/animated-background";
import { SidebarLayout } from "@/components/layout/app-sidebar";
import CommandPalette from "@/components/command-palette/command-palette";
import { NavigationProgress } from "@/components/layout/navigation-progress";
import { AgentFab } from "@/components/ai/agent-fab";
import { OfflineProvider } from "@/components/offline/offline-provider";
import { OfflineSyncBanner } from "@/components/offline/offline-sync-banner";
import { OfflineAiGate } from "@/components/offline/offline-ai-gate";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <OfflineProvider>
      <NavigationProgress />
      <AnimatedBackground />
      <CommandPalette />
      <OfflineAiGate>
        <AgentFab />
      </OfflineAiGate>
      <OfflineSyncBanner />
      <SidebarLayout>{children}</SidebarLayout>
    </OfflineProvider>
  );
}
