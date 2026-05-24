import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function DashboardPage() {
  return (
    <Card className="max-w-lg">
      <CardHeader>
        <CardTitle>Dashboard</CardTitle>
        <CardDescription>Placeholder route group for Phase 2 features.</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Habits, moods, SRS, and projects will live here.
        </p>
      </CardContent>
    </Card>
  );
}
