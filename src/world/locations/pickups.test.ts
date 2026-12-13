import { BufferAttribute, Group, Mesh } from "three";
import { describe, expect, it } from "vitest";
import { createPickups, pickIdOf } from "./pickups";

describe("pickups", () => {
  it("finds the pick group a mesh sits in", () => {
    const root = new Group();
    const pick = new Group();
    pick.name = "pick_surfboard";
    const board = new Mesh();
    const chair = new Mesh();
    root.add(pick, chair);
    pick.add(board);
    expect(pickIdOf(board, root)).toBe("surfboard");
    expect(pickIdOf(chair, root)).toBeUndefined();
  });

  it("collapses a carried part's vertices and restores them exactly", () => {
    const values = Float32Array.from({ length: 18 }, (_, index) => index + 1);
    const position = new BufferAttribute(values.slice(), 3);
    const pickups = createPickups(position, [
      { id: "surfboard", start: 0, end: 2 }, { id: "surfboard", start: 2, end: 5 },
    ]);

    pickups.set("surfboard", true);
    expect(position.array).toEqual(values);
    pickups.flush();
    expect(Array.from(position.array.slice(0, 6))).toEqual([1, 2, 3, 1, 2, 3]);
    expect(Array.from(position.array.slice(6, 15))).toEqual([7, 8, 9, 7, 8, 9, 7, 8, 9]);
    expect(Array.from(position.array.slice(15))).toEqual([16, 17, 18]);
    expect(position.updateRanges).toEqual([{ start: 0, count: 6 }, { start: 6, count: 9 }]);

    pickups.set("surfboard", false);
    pickups.flush();
    expect(position.array).toEqual(values);
  });
});
