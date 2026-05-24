/**
 * Hindsight AI memory service stub (Phase 2+).
 * @see https://github.com/vectorize-io/hindsight
 */

export type HindsightConfig = {
  baseUrl: string;
};

export function getHindsightConfig(): HindsightConfig {
  const baseUrl = process.env.HINDSIGHT_API_URL ?? "http://localhost:8888";
  return { baseUrl };
}

export function createHindsightClient(): never {
  throw new Error("Hindsight client not configured (Phase 2)");
}
