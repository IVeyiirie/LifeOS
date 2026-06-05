import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { GoalDetailClient } from "@/components/goals/goal-detail-client";
import { readGoal } from "@/lib/goals";
import { notFound } from "next/navigation";

export default async function GoalDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const goal = await readGoal(slug);
  if (!goal) notFound();

  return (
    <div className="space-y-6 animate-fade-in">
      <Link
        href="/dashboard/goals"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to goals
      </Link>
      <GoalDetailClient goal={goal} />
    </div>
  );
}
