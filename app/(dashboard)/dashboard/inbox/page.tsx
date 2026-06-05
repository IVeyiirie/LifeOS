import { Inbox } from "lucide-react";
import InboxPanel from "@/components/inbox/inbox-panel";

export default function InboxPage() {
  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Inbox className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Capture Inbox</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Quick captures waiting to become notes, tasks, or goal milestones
        </p>
      </div>
      <InboxPanel />
    </div>
  );
}
