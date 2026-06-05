import type { ProposedAction } from "./types";

const TTL_MS = 60 * 60 * 1000;
const store = new Map<string, ProposedAction & { expiresAt: number }>();

function prune() {
  const now = Date.now();
  for (const [id, entry] of store) {
    if (entry.expiresAt <= now) store.delete(id);
  }
}

export function storeProposedActions(actions: ProposedAction[]): ProposedAction[] {
  prune();
  for (const action of actions) {
    store.set(action.id, { ...action, expiresAt: Date.now() + TTL_MS });
  }
  return actions;
}

export function getProposedAction(id: string): ProposedAction | null {
  prune();
  const entry = store.get(id);
  if (!entry) return null;
  const { expiresAt: _, ...action } = entry;
  return action;
}

export function removeProposedAction(id: string): void {
  store.delete(id);
}
