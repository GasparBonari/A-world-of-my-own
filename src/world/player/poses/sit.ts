import type { CharacterPose, PoseClip } from "../poseSampler";

// Hips rest on a 0.78 m seat (the cabin chair) with the thighs angled just under a 0.95 m desk top.
// The chibi hops up, so the clip also plays backwards to stand.
export const seated = {
  lift: 0.25,
  joints: {
    spine: [8, 0, 0], head: [-6, 0, 0],
    leg_upper_l: [-80, 0, -3], leg_lower_l: [75, 0, 0], foot_l: [5, 0, 0],
    leg_upper_r: [-80, 0, 3], leg_lower_r: [75, 0, 0], foot_r: [5, 0, 0],
    arm_upper_l: [-62, 0, 4], arm_lower_l: [-12, 0, 0], hand_l: [18, 0, 0],
    arm_upper_r: [-60, 0, -4], arm_lower_r: [-4, 0, 0], hand_r: [6, 0, 0],
  },
} as const satisfies CharacterPose;

export const sit: PoseClip = {
  duration: 8,
  once: true,
  frames: [
    { frame: 0, joints: {} },
    {
      frame: 2, lift: -0.055,
      joints: {
        spine: [16, 0, 0], head: [-10, 0, 0],
        leg_upper_l: [-30, 0, 0], leg_lower_l: [55, 0, 0], foot_l: [-25, 0, 0],
        leg_upper_r: [-30, 0, 0], leg_lower_r: [55, 0, 0], foot_r: [-25, 0, 0],
        arm_upper_l: [25, 0, -6], arm_lower_l: [-20, 0, 0],
        arm_upper_r: [25, 0, 6], arm_lower_r: [-20, 0, 0],
      },
    },
    {
      frame: 4, lift: 0.4,
      joints: {
        spine: [4, 0, 0], head: [-4, 0, 0],
        leg_upper_l: [-75, 0, -4], leg_lower_l: [95, 0, 0], foot_l: [-10, 0, 0],
        leg_upper_r: [-75, 0, 4], leg_lower_r: [95, 0, 0], foot_r: [-10, 0, 0],
        arm_upper_l: [-45, 0, -12], arm_lower_l: [-30, 0, 0],
        arm_upper_r: [-45, 0, 12], arm_lower_r: [-30, 0, 0],
      },
    },
    { frame: 6, ...seated },
  ],
};
