import { AnnotateResponse, Thesis } from "./types";

export function mergeThesesFromResponse(
  current: Thesis[],
  response: AnnotateResponse,
): Thesis[] {
  const incoming =
    (response as { updatedTheses?: Thesis[] }).updatedTheses ||
    (response as { newTheses?: Thesis[] }).newTheses ||
    [];

  if (!incoming.length) return current;

  const incomingById = new Map(incoming.map((t) => [t.id, t]));
  const existingIds = new Set(current.map((t) => t.id));

  const updated = current.map((thesis) =>
    incomingById.get(thesis.id) || thesis,
  );

  const newOnes = incoming.filter((thesis) => !existingIds.has(thesis.id));

  return [...updated, ...newOnes];
}

export function replaceThesis(
  current: Thesis[],
  updated: Thesis,
): Thesis[] {
  return current.map((thesis) =>
    thesis.id === updated.id ? updated : thesis,
  );
}
