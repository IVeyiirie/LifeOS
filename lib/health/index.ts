import { checkPostgres } from "@/lib/db/postgres";
import { checkNeo4j } from "@/lib/db/neo4j";
import { checkQdrant } from "@/lib/db/qdrant";
import { checkNotesFilesystem } from "@/lib/notes/fs";
import { checkHindsight } from "@/lib/ai/hindsight";
import type { ServiceCheck } from "@/lib/db/shared";
import {
  downCheck,
  skippedCheck,
  upCheck,
} from "@/lib/db/shared";

export type HealthReport = {
  /** `ok` when notes filesystem is writable; `error` when it is not. */
  status: "ok" | "degraded" | "error";
  phase: 2;
  checks: {
    filesystem: ServiceCheck & { path?: string };
    postgres: ServiceCheck;
    neo4j: ServiceCheck;
    qdrant: ServiceCheck;
    hindsight: ServiceCheck;
  };
};

export async function getHealthReport(): Promise<HealthReport> {
  const [fs, postgres, neo4j, qdrant, hindsight] = await Promise.all([
    checkNotesFilesystem(),
    checkPostgres(),
    checkNeo4j(),
    checkQdrant(),
    checkHindsight(),
  ]);

  const checks: HealthReport["checks"] = {
    filesystem: fs.ok
      ? upCheck(fs.path)
      : downCheck(fs.message ?? "Filesystem check failed"),
    postgres: postgres.ok
      ? upCheck()
      : downCheck(postgres.message ?? "PostgreSQL down"),
    neo4j: neo4j.ok ? upCheck() : downCheck(neo4j.message ?? "Neo4j down"),
    qdrant: qdrant.ok ? upCheck() : downCheck(qdrant.message ?? "Qdrant down"),
    hindsight: hindsight.ok
      ? upCheck()
      : downCheck(hindsight.message ?? "Hindsight down"),
  };

  if (fs.path) {
    checks.filesystem = { ...checks.filesystem, path: fs.path };
  }

  const filesystemUp = checks.filesystem.status === "up";
  const optionalDown = ["postgres", "neo4j", "qdrant", "hindsight"].some(
    (key) => checks[key as keyof typeof checks].status === "down",
  );

  let status: HealthReport["status"] = "ok";
  if (!filesystemUp) {
    status = "error";
  } else if (optionalDown) {
    status = "degraded";
  }

  return {
    status,
    phase: 2,
    checks,
  };
}

export function skippedLearningChecks(): {
  qdrant: ServiceCheck;
  hindsight: ServiceCheck;
} {
  return {
    qdrant: skippedCheck("Learning Mode off"),
    hindsight: skippedCheck("Learning Mode off"),
  };
}
