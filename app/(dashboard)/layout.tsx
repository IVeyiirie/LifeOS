import { AnimatedBackground } from "@/components/layout/animated-background";
import { SidebarLayout } from "@/components/layout/app-sidebar";
import CommandPalette from "@/components/command-palette/command-palette";
import { NavigationProgress } from "@/components/layout/navigation-progress";
import { AgentFab } from "@/components/ai/agent-fab";
import { NoteDraftSync } from "@/components/offline/note-draft-sync";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <NavigationProgress />
      <AnimatedBackground />
      <CommandPalette />
      <AgentFab />
      <NoteDraftSync />
      <SidebarLayout>{children}</SidebarLayout>
    </>
  );
}
