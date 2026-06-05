import CreateGoalFormEnhanced from "@/components/goals/create-goal-form-enhanced";

export default function NewGoalPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Goal</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Set a target, link habits, and track milestones
        </p>
      </div>
      <CreateGoalFormEnhanced />
    </div>
  );
}
