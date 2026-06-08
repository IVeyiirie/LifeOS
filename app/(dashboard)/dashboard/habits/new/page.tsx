"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import CreateHabitForm from "@/components/habits/create-habit-form";

export default function NewHabitPage() {
  const router = useRouter();

  return (
    <div className="space-y-6 animate-fade-in max-w-lg mx-auto">
      <Link
        href="/dashboard/habits"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to habits
      </Link>
      <CreateHabitForm
        inline
        onClose={() => router.push("/dashboard/habits")}
      />
    </div>
  );
}
