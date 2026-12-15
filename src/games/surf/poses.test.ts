import { describe, expect, it } from "vitest";
import { isSurfPoseName, sampleSurfPose, surfPoses, type SurfClip } from "./poses";

const joints = new Set([
  "root", "hips", "spine", "head",
  "arm_upper_l", "arm_lower_l", "hand_l", "arm_upper_r", "arm_lower_r", "hand_r",
  "leg_upper_l", "leg_lower_l", "foot_l", "leg_upper_r", "leg_lower_r", "foot_r",
]);
const clips = Object.entries(surfPoses) as [string, SurfClip][];

describe("surf poses", () => {
  it("covers every pose 9.2b asks for", () => {
    expect(Object.keys(surfPoses)).toEqual([
      "carry", "carry-run", "wade", "paddle", "duck-dive", "sit", "sit-turn",
      "pop-up", "stand", "carve-left", "carve-right", "crouch", "wipeout",
    ]);
  });

  it.each(clips)("%s keys start at 0, stay in order within the clip and only drive the character's joints", (_, clip) => {
    expect(clip.keys[0].frame).toBe(0);
    clip.keys.forEach((key, index) => {
      if (index > 0) expect(key.frame).toBeGreaterThan(clip.keys[index - 1].frame);
      expect(key.frame).toBeLessThan(clip.duration);
      for (const id of Object.keys(key.joints)) expect(joints).toContain(id);
      for (const value of [...key.body.at, ...key.body.rot, ...key.board.at, ...key.board.rot]) {
        expect(Number.isFinite(value)).toBe(true);
      }
    });
  });

  it("interpolates between keys at whole frames", () => {
    const clip = surfPoses["duck-dive"];
    const [from, to] = clip.keys;
    const half = sampleSurfPose(clip, (from.frame + to.frame) / 2 + 0.4);
    const t = (Math.floor((from.frame + to.frame) / 2 + 0.4) - from.frame) / (to.frame - from.frame);
    expect(half.body.at[1]).toBeCloseTo(from.body.at[1] + (to.body.at[1] - from.body.at[1]) * t);
    expect(half.board.rot[0]).toBeCloseTo(from.board.rot[0] + (to.board.rot[0] - from.board.rot[0]) * t);
  });

  it("holds a once-only clip's last key and wraps a looping clip into its first", () => {
    const wipeout = surfPoses.wipeout;
    const last = wipeout.keys[wipeout.keys.length - 1];
    expect(sampleSurfPose(wipeout, 500).body).toEqual(last.body);
    expect(sampleSurfPose(wipeout, -3).body).toEqual(wipeout.keys[0].body);

    const paddle = surfPoses.paddle;
    expect(sampleSurfPose(paddle, paddle.duration).joints).toEqual(sampleSurfPose(paddle, 0).joints);
    expect(sampleSurfPose(paddle, paddle.duration * 3 + 2)).toEqual(sampleSurfPose(paddle, 2));
  });

  it("strokes one arm while the other recovers", () => {
    const pose = sampleSurfPose(surfPoses.paddle, 0);
    expect(pose.joints.arm_upper_l).not.toEqual(pose.joints.arm_upper_r);
  });

  it("recognises pose names", () => {
    expect(isSurfPoseName("pop-up")).toBe(true);
    expect(isSurfPoseName("toString")).toBe(false);
    expect(isSurfPoseName(null)).toBe(false);
  });
});
