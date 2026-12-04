import { describe, expect, it } from "vitest";
import { mixPoses, poseFps, poseFrameAt, samplePose, type PoseClip } from "./poseSampler";
import { characterPoses, isCharacterPoseName } from "./poses";

const clip: PoseClip = {
  duration: 12,
  frames: [
    { frame: 0, joints: { head: [-12, 24, 0] } },
    { frame: 6, lift: 0.1, joints: { spine: [24, 0, -6] } },
  ],
};

describe("pose sampling", () => {
  it("holds the same sample until the next 12 fps tick", () => {
    expect(poseFps).toBe(12);
    expect(poseFrameAt(0.249)).toBe(2);
    expect(poseFrameAt(0.25)).toBe(3);
    expect(poseFrameAt(0.332)).toBe(3);
    expect(poseFrameAt(1 / 3)).toBe(4);
    expect(poseFrameAt(-1)).toBe(0);
    expect(poseFrameAt(NaN)).toBe(0);
  });

  it("interpolates rotations toward rest for a missing joint and blends vertical lift", () => {
    expect(samplePose(clip, 3)).toEqual({
      joints: { head: [-6, 12, 0], spine: [12, 0, -3] },
      lift: 0.05,
    });
    expect(samplePose(clip, 6)).toBe(clip.frames[1]);
  });

  it("blends back to the first keyframe and repeats the cycle", () => {
    expect(samplePose(clip, 9)).toEqual(samplePose(clip, 3));
    expect(samplePose(clip, 12)).toBe(clip.frames[0]);
    expect(samplePose(clip, 27)).toEqual(samplePose(clip, 3));
  });

  it("holds the last keyframe of a one-shot clip", () => {
    const once = { ...clip, once: true };
    expect(samplePose(once, 3)).toEqual(samplePose(clip, 3));
    expect(samplePose(once, 9)).toBe(clip.frames[1]);
    expect(samplePose(once, 40)).toBe(clip.frames[1]);
    expect(samplePose(once, -2)).toBe(clip.frames[0]);
  });

  it("mixes two poses for clip transitions", () => {
    const [from, to] = clip.frames;
    expect(mixPoses(from, to, 0.5)).toEqual(samplePose(clip, 3));
    expect(mixPoses(from, to, 1)).toBe(to);
    expect(mixPoses(from, to, -1)).toBe(from);
  });

  it("ends the sit clip on the first typing frame and the reach on rest", () => {
    const { sit, type, interact, idle } = characterPoses;
    const posture = (clip: PoseClip, frame: number) => {
      const { joints, lift = 0 } = samplePose(clip, frame);
      return { joints, lift };
    };
    expect(posture(sit, sit.duration - 1)).toEqual(posture(type, 0));
    expect(posture(sit, 0)).toEqual(posture(idle, 0));
    expect(posture(interact, interact.duration - 1)).toEqual(posture(idle, 0));
  });

  it.each(Object.entries(characterPoses))("has ordered keyframes and finite samples for %s", (_, pose) => {
    for (let index = 1; index < pose.frames.length; index++) {
      expect(pose.frames[index].frame).toBeGreaterThan(pose.frames[index - 1].frame);
      expect(pose.frames[index].frame).toBeLessThan(pose.duration);
    }
    for (let frame = 0; frame < pose.duration; frame++) {
      const { joints, lift } = samplePose(pose, frame);
      expect(Object.values(joints).flat().every(Number.isFinite)).toBe(true);
      expect(Number.isFinite(lift ?? 0)).toBe(true);
    }
  });

  it("allows only authored pose names", () => {
    expect(isCharacterPoseName("walk")).toBe(true);
    expect(isCharacterPoseName("constructor")).toBe(false);
    expect(isCharacterPoseName(null)).toBe(false);
  });
});
