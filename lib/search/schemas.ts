import { z } from "zod";

export const searchQuerySchema = z.object({
  q: z.string().min(1).max(200),
  mode: z.enum(["fulltext", "semantic", "hybrid", "memory"]).default("fulltext"),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;

export interface SearchResult {
  slug: string;
  title: string;
  snippet: string;
  score: number;
  source: "postgres" | "filesystem" | "qdrant";
  updatedAt?: string;
}

export interface MemorySearchResult {
  id: string;
  text: string;
  type?: string;
  score: number;
}

export interface SearchResponse {
  results: SearchResult[];
  total: number;
  query: string;
  mode: string;
}
