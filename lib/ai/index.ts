export {
  createHindsightClient,
  checkHindsight,
  getHindsightConfig,
  type HindsightClient,
  type HindsightConfig,
  type MemoryEntry,
  type RetainItem,
} from "./hindsight";
export {
  indexNoteForLearning,
  recallLearningMemories,
} from "./learning-index";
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
  DIGEST_PROMPT,
} from "./prompts";
export {
  generateDigest,
  getDigestStats,
  type DigestData,
  type DigestPeriod,
} from "./digest";
