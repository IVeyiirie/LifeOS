import {
  getLearningModeFromCookies,
  getLearningModeFromHeader,
  LEARNING_MODE_HEADER,
} from "@/lib/learning-mode";

export async function resolveLearningMode(
  request: Request,
): Promise<boolean> {
  const header = request.headers.get(LEARNING_MODE_HEADER);
  if (header !== null) {
    return getLearningModeFromHeader(header);
  }
  return getLearningModeFromCookies();
}
