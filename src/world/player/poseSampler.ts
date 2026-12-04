export const poseFps = 12;

export type CharacterJoint = "root" | "hips" | "spine" | "head"
  | `${"arm_upper" | "arm_lower" | "hand" | "leg_upper" | "leg_lower" | "foot"}_${"l" | "r"}`;
export type JointRotation = readonly [x: number, y: number, z: number];
export type CharacterPose = {
  joints: Readonly<Partial<Record<CharacterJoint, JointRotation>>>;
  lift?: number;
};
type Keyframe = CharacterPose & { frame: number };
export type PoseClip = {
  duration: number;
  /** Plays once and holds its last keyframe instead of looping back to the first. */
  once?: boolean;
  frames: readonly [Keyframe & { frame: 0 }, ...Keyframe[]];
};

const rest: JointRotation = [0, 0, 0];

export function poseFrameAt(seconds: number) {
  return Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds * poseFps) : 0;
}

export function samplePose(clip: PoseClip, frame: number): CharacterPose {
  const step = clip.once ? Math.max(0, Math.min(frame, clip.duration - 1)) : frame % clip.duration;
  let from: Keyframe = clip.frames[0];
  for (let index = 1; index < clip.frames.length; index++) {
    const to = clip.frames[index];
    if (step < to.frame) return interpolate(from, to, (step - from.frame) / (to.frame - from.frame));
    from = to;
  }
  if (clip.once) return from;
  return interpolate(from, clip.frames[0], (step - from.frame) / (clip.duration - from.frame));
}

export function mixPoses(from: CharacterPose, to: CharacterPose, ratio: number): CharacterPose {
  return ratio >= 1 ? to : interpolate(from, to, Math.max(0, ratio));
}

function interpolate(from: CharacterPose, to: CharacterPose, ratio: number): CharacterPose {
  if (ratio === 0) return from;
  const joints: Partial<Record<CharacterJoint, JointRotation>> = {};
  const ids = new Set([...Object.keys(from.joints), ...Object.keys(to.joints)] as CharacterJoint[]);
  const lerp = (a: number, b: number) => a + (b - a) * ratio;
  for (const id of ids) {
    const [ax, ay, az] = from.joints[id] ?? rest;
    const [bx, by, bz] = to.joints[id] ?? rest;
    joints[id] = [lerp(ax, bx), lerp(ay, by), lerp(az, bz)];
  }
  return { joints, lift: lerp(from.lift ?? 0, to.lift ?? 0) };
}
