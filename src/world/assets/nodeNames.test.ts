import { describe, expect, it } from "vitest";
import { parseNodeName } from "./nodeNames";

describe("parseNodeName", () => {
  it.each([
    ["ix_bookshelf", "ix", "bookshelf"],
    ["col_box", "col", "box"],
    ["col_circle", "col", "circle"],
    ["cut_wall_px", "cut", "wall_px"],
    ["zone_interior", "zone", "interior"],
    ["fx_window_left", "fx", "window_left"],
    ["spawn_door_outside", "spawn", "door_outside"],
    ["j_arm_lower_l", "j", "arm_lower_l"],
    ["pick_surfboard", "pick", "surfboard"],
  ])("interprets %s", (name, prefix, id) => {
    expect(parseNodeName(name)).toEqual({ prefix, id });
  });

  it("strips either three-digit duplicate suffix and keeps other digits", () => {
    expect(parseNodeName("col_box001")).toEqual({ prefix: "col", id: "box" });
    expect(parseNodeName("cut_roof_023")).toEqual({ prefix: "cut", id: "roof" });
    expect(parseNodeName("ix_desk_02")).toEqual({ prefix: "ix", id: "desk_02" });
  });

  it.each(["roof", "interact_desk", "ix", "ix_", "j__head", "ix_Foo", "cut_roof.left", "col_capsule", "col_box_extra"])(
    "ignores %s",
    (name) => expect(parseNodeName(name)).toBeNull(),
  );
});
