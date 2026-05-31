import { createHash } from "crypto";
import fs from "fs";
import path from "path";

const EMBEDDING_CACHE_DIR = ".cache/embeddings";

function getProjectRoot(): string {
  // Walk up from cwd to find package.json or just use cwd
  return process.cwd();
}

function contentHash(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

function getCachePath(hash: string): string {
  return path.join(getProjectRoot(), EMBEDDING_CACHE_DIR, `${hash}.json`);
}

/**
 * Retrieve a cached embedding vector for the given content.
 * Returns null on cache miss or any read error (transparent fallback).
 */
export function getCachedEmbedding(content: string): number[] | null {
  try {
    const hash = contentHash(content);
    const cachePath = getCachePath(hash);
    if (!fs.existsSync(cachePath)) return null;

    const raw = fs.readFileSync(cachePath, "utf-8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.vector)) {
      return parsed.vector as number[];
    }
    return null;
  } catch (error) {
    console.warn("Embedding cache read failed (transparent):", error);
    return null;
  }
}

/**
 * Store an embedding vector in the filesystem cache keyed by content hash.
 * Silently ignores failures (transparent fallback).
 */
export function cacheEmbedding(content: string, vector: number[]): void {
  try {
    const hash = contentHash(content);
    const cachePath = getCachePath(hash);
    const dir = path.dirname(cachePath);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(cachePath, JSON.stringify({ hash, vector }), "utf-8");
  } catch (error) {
    console.warn("Embedding cache write failed (transparent):", error);
  }
}

/**
 * Clear all cached embeddings by removing the cache directory.
 * Returns true if cleared, false if nothing to clear.
 */
export function clearEmbeddingCache(): boolean {
  try {
    const dir = path.join(getProjectRoot(), EMBEDDING_CACHE_DIR);
    if (!fs.existsSync(dir)) return false;
    fs.rmSync(dir, { recursive: true, force: true });
    return true;
  } catch (error) {
    console.warn("Embedding cache clear failed:", error);
    return false;
  }
}
