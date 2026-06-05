import { Sun } from "lucide-react";
import RoutineRunner from "@/components/routines/routine-runner";

export default function RoutinesPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Sun className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Routines</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Morning and evening stacks — habits, journal, review in one flow
        </p>
      </div>
      <RoutineRunner />
    </div>
  );
}
