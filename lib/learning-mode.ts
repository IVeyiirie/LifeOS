import { cookies } from "next/headers";

export const LEARNING_MODE_COOKIE = "life-os-learning-mode";
export const LEARNING_MODE_HEADER = "x-life-os-learning-mode";

export function isLearningModeEnabled(
  value: string | undefined | null,
): boolean {
  return value === "1" || value === "true";
}

export async function getLearningModeFromCookies(): Promise<boolean> {
  const store = await cookies();
  return isLearningModeEnabled(store.get(LEARNING_MODE_COOKIE)?.value);
}

export function getLearningModeFromHeader(
  headerValue: string | null,
): boolean {
  return isLearningModeEnabled(headerValue);
}
