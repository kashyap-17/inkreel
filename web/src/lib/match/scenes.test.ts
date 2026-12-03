import { describe, expect, it } from "vitest";
import { cosine, groupScenes } from "./scenes";

const MIN = 60_000;

describe("groupScenes", () => {
  it("joins stacks taken close together that look nearly the same", () => {
    const { scenes, pairs } = groupScenes([
      { stackId: "k1", takenAt: 0, vector: [1, 0, 0] },
      { stackId: "k2", takenAt: 0.5 * MIN, vector: [0.99, 0.1, 0] },
      { stackId: "k3", takenAt: 1 * MIN, vector: [0, 1, 0] },
    ]);
    expect(scenes.get("k2")).toBe("k1");
    expect(scenes.get("k3")).toBe("k3");
    expect(pairs.map(([a, b]) => `${a}-${b}`)).toEqual(["k1-k2", "k1-k3", "k2-k3"]);
  });

  it("keeps look-alikes apart when they were taken further apart than the stacking window", () => {
    const { scenes, pairs } = groupScenes([
      { stackId: "k1", takenAt: 0, vector: [1, 0] },
      { stackId: "k2", takenAt: 10 * MIN, vector: [1, 0] },
    ]);
    expect(scenes.get("k2")).toBe("k2");
    expect(pairs).toEqual([]);
  });

  it("chains a run of look-alikes into one scene, whatever the input order", () => {
    const { scenes } = groupScenes([
      { stackId: "k3", takenAt: 2 * MIN, vector: [1, 0.02] },
      { stackId: "k1", takenAt: 0, vector: [1, 0] },
      { stackId: "k2", takenAt: 1 * MIN, vector: [1, 0.01] },
    ]);
    expect(new Set(scenes.values()).size).toBe(1);
  });
});

describe("cosine", () => {
  it("is 1 for the same direction and 0 for a zero vector", () => {
    expect(cosine([2, 0], [5, 0])).toBeCloseTo(1);
    expect(cosine([0, 0], [1, 0])).toBe(0);
  });
});
