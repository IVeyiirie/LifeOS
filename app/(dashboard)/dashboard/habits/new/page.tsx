"use client";

import { useRouter } from "next/navigation";
import CreateHabitForm from "@/components/habits/create-habit-form";

export default function NewHabitPage() {
  const router = useRouter();

  return (
    <div className="animate-fade-in">
      <CreateHabitForm onClose={() => router.push("/dashboard/habits")} />
    </div>
  );
}
