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

describe("groupScenes on similarities measured on a phone (3 Dec)", () => {
  // Unit vectors at a given cosine to [1, 0].
  const alike = (c: number) => [c, Math.sqrt(1 - c * c)];
  it("joins the mug pair (0.886) and the near-miss (0.892), keeps different shots (0.810) apart", () => {
    const { scenes } = groupScenes([
      { stackId: "mug1", takenAt: 0, vector: [1, 0] },
      { stackId: "mug2", takenAt: 9_000, vector: alike(0.8858) },
    ]);
    expect(scenes.get("mug2")).toBe("mug1");
    const near = groupScenes([
      { stackId: "a", takenAt: 0, vector: [1, 0] },
      { stackId: "b", takenAt: 20_000, vector: alike(0.8916) },
    ]);
    expect(near.scenes.get("b")).toBe("a");
    const apart = groupScenes([
      { stackId: "x", takenAt: 0, vector: [1, 0] },
      { stackId: "y", takenAt: 6_000, vector: alike(0.8103) },
    ]);
    expect(apart.scenes.get("y")).toBe("y");
  });
});

describe("cosine", () => {
  it("is 1 for the same direction and 0 for a zero vector", () => {
    expect(cosine([2, 0], [5, 0])).toBeCloseTo(1);
    expect(cosine([0, 0], [1, 0])).toBe(0);
  });
});
