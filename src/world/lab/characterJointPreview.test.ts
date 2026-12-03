import { describe, expect, it } from "vitest";
import { readCharacterJointPose } from "./characterJointPreview";

describe("character joint preview links", () => {
  it("uses the rest pose when the joint is missing or unknown", () => {
    for (const query of ["x=60", "joint=unknown&x=60"]) {
      expect(readCharacterJointPose(new URLSearchParams(query))).toEqual({
        joint: "head", angles: { x: 0, y: 0, z: 0 },
      });
    }
  });

  it("rounds slider angles and clamps to the inspection range", () => {
    expect(readCharacterJointPose(new URLSearchParams("joint=hand_l&x=120&y=-90&z=2.6"))).toEqual({
      joint: "hand_l", angles: { x: 60, y: -60, z: 3 },
    });
  });

  it("uses zero for invalid and missing angles", () => {
    expect(readCharacterJointPose(new URLSearchParams("joint=foot_r&x=Infinity&y=abc"))).toEqual({
      joint: "foot_r", angles: { x: 0, y: 0, z: 0 },
    });
  });
});
