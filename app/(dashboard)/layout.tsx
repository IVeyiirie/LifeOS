import { AnimatedBackground } from "@/components/layout/animated-background";
import { SidebarLayout } from "@/components/layout/app-sidebar";
import CommandPalette from "@/components/command-palette/command-palette";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AnimatedBackground />
      <CommandPalette />
      <SidebarLayout>{children}</SidebarLayout>
    </>
  );
}
