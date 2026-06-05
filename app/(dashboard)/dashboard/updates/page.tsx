import { Newspaper } from "lucide-react";
import UpdatesFeed from "@/components/updates/updates-feed";
import { getChangelog } from "@/lib/updates/changelog";

export default function UpdatesPage() {
  const updates = getChangelog();

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Newspaper className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Updates</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Release notes and major changes to Life OS
        </p>
      </div>
      <UpdatesFeed updates={updates} />
    </div>
  );
}
