import { Bell } from "lucide-react";
import NotificationInbox from "@/components/notifications/inbox";

export default function NotificationsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Bell className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Inbox</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Notifications from automation rules and agents
        </p>
      </div>
      <NotificationInbox />
    </div>
  );
}
