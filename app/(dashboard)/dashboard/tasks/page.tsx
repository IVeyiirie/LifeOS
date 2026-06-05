import { CheckSquare } from "lucide-react";
import TaskList from "@/components/tasks/task-list";
import { listTasks } from "@/lib/tasks";

export default async function TasksPage() {
  const tasks = await listTasks();

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <CheckSquare className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Action items across your goals and notes
        </p>
      </div>
      <TaskList initialTasks={tasks} />
    </div>
  );
}
