import { describe, expect, it } from "vitest";
import { clusterLamps, emissivePositions, lampSlots, nearestLamps, registerLamps, registeredLamps } from "./nightLights";

describe("night lights", () => {
  it("groups a window's corners into one source at their centre and keeps distant panes apart", () => {
    const window = [0, 1, 0, 0.6, 1, 0, 0, 1.8, 0, 0.6, 1.8, 0];
    const lantern = [5, 1, 5, 5.1, 1.1, 5];
    const [pane, lamp, ...rest] = clusterLamps([...window, ...lantern]);
    expect(rest).toEqual([]);
    expect(pane.x).toBeCloseTo(0.3);
    expect(pane.y).toBeCloseTo(1.4);
    expect(lamp.x).toBeCloseTo(5.05);
    // A larger glowing area reaches further.
    expect(pane.reach).toBeGreaterThan(lamp.reach);
  });

  it("reads only the vertices painted in the emissive row", () => {
    const attribute = (values: number[], size: number) => ({
      count: values.length / size,
      getX: (index: number) => values[index * size],
      getY: (index: number) => values[index * size + 1],
      getZ: (index: number) => values[index * size + 2],
    });
    const position = attribute([0, 0, 0, 1, 2, 3, 4, 5, 6], 3);
    const cell = attribute([2, 7, 3, 1, 1, 7.002], 2);
    expect(emissivePositions([{ position, cell }], 7)).toEqual([0, 0, 0, 4, 5, 6]);
  });

  it("caps the reach of a large glow", () => {
    const ring = Array.from({ length: 16 }, (_, index) => {
      const angle = index / 16 * Math.PI * 2;
      return [Math.cos(angle) * 0.6, 20, Math.sin(angle) * 0.6];
    }).flat();
    for (const { reach } of clusterLamps(ring)) expect(reach).toBeLessThanOrEqual(7);
  });

  it("orders sources by distance from the focus and keeps the slot limit", () => {
    const sources = Array.from({ length: lampSlots + 4 }, (_, index) => ({ x: index * 10, y: 0, z: 0, reach: 3 }));
    const nearest = nearestLamps(sources, 52, 0, 0);
    expect(nearest).toHaveLength(lampSlots);
    expect(nearest.slice(0, 3).map(({ x }) => x)).toEqual([50, 60, 40]);
  });

  it("forgets the sources when their scene unregisters", () => {
    const focus = { x: 0, y: 0, z: 0 };
    const sources = [{ x: 1, y: 2, z: 3, reach: 3 }];
    const unregister = registerLamps(sources, focus);
    expect(registeredLamps()).toEqual({ sources, focus });
    unregister();
    expect(registeredLamps()).toEqual({ sources: [], focus: null });
  });
});
