// Scenes: stacks that look nearly the same once indexed. Plain code, no AI.
import { STACKING } from "@/lib/photos/stacks";

export function cosine(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i]! * b[i]!;
    na += a[i]! * a[i]!;
    nb += b[i]! * b[i]!;
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/**
 * Groups stacks whose top picks were taken within the stacking window and whose vectors are at
 * least `STACKING.minSceneSimilarity` alike. The hash used for stacks misses handheld shots that
 * shift a little; the vectors catch them. Inkreel suggests at most one photo per scene; the user
 * can still choose more. Also returns every pair taken close together with its similarity, for
 * the test record, so the threshold can be tuned on real photos.
 */
export function groupScenes(
  stacks: { stackId: string; takenAt: number; vector: ArrayLike<number> }[],
  minSimilarity = STACKING.minSceneSimilarity,
): { scenes: Map<string, string>; pairs: [string, string, number][] } {
  const windowMs = STACKING.windowMinutes * 60_000;
  const parent = new Map(stacks.map((s) => [s.stackId, s.stackId]));
  const root = (id: string): string => {
    const p = parent.get(id)!;
    return p === id ? id : root(p);
  };
  const pairs: [string, string, number][] = [];
  const byTime = [...stacks].sort((a, b) => a.takenAt - b.takenAt);
  byTime.forEach((a, i) => {
    for (const b of byTime.slice(i + 1)) {
      if (b.takenAt - a.takenAt > windowMs) break;
      const similarity = cosine(a.vector, b.vector);
      pairs.push([a.stackId, b.stackId, Math.round(similarity * 10_000) / 10_000]);
      if (similarity >= minSimilarity) parent.set(root(b.stackId), root(a.stackId));
    }
  });
  return { scenes: new Map(stacks.map((s) => [s.stackId, root(s.stackId)])), pairs };
}
