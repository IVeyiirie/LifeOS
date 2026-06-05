import { readSettings } from "@/lib/settings/store";

/** Whether note saves should sync to Postgres, Neo4j, and Qdrant. */
export function resolveAutoSync(): boolean {
  return readSettings().autoSync;
}
