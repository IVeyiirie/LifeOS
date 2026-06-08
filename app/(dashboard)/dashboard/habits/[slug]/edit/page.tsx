import { notFound } from "next/navigation";
import { readHabit } from "@/lib/habits";
import EditHabitClient from "./edit-habit-client";

export default async function EditHabitPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const habit = await readHabit(slug);
  if (!habit) notFound();

  return <EditHabitClient habit={habit} />;
}
