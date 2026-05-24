/**
 * Deepseek LLM service stub (Phase 2+).
 * API keys must remain server-side only.
 */

export function getDeepseekApiKey(): string | undefined {
  return process.env.DEEPSEEK_API_KEY;
}

export function createDeepseekClient(): never {
  throw new Error("Deepseek client not configured (Phase 2)");
}
