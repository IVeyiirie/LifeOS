export {
  createHindsightClient,
  getHindsightConfig,
  type HindsightClient,
  type HindsightConfig,
  type MemoryEntry,
} from "./hindsight";
export { indexNoteForLearning } from "./learning-index";
export {
  getDeepseekApiKey,
  isDeepseekConfigured,
  chatStream,
  chatComplete,
  type ChatMessage,
} from "./deepseek";
export {
  startTutorSession,
  tutorChat,
  generateQuiz,
  generalChat,
  getSession,
  type TutorSession,
  type QuizQuestion,
  type QuizResult,
  type TutorAction,
  type TutorResponse,
} from "./tutor";
export {
  TUTOR_SYSTEM_PROMPT,
  QUIZ_GENERATION_PROMPT,
  GENERAL_ASSISTANT_PROMPT,
} from "./prompts";
