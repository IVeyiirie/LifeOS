import FitnessApp from "@/components/fitness/fitness-app";
import { getFitnessOverview } from "@/lib/fitness/overview";

export default async function FitnessPage() {
  const today = new Date().toISOString().split("T")[0]!;
  const initialData = await getFitnessOverview(today);
  return <FitnessApp initialData={initialData} />;
}
