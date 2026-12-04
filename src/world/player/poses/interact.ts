import type { PoseClip } from "../poseSampler";

// A one-handed reach at chest height reads for shelves, tables and wall art alike.
// The panel opens on the touch at frame 5; the clip settles back to rest behind it.
export const interact: PoseClip = {
  duration: 10,
  once: true,
  frames: [
    { frame: 0, joints: {} },
    {
      frame: 3, lift: -0.01,
      joints: {
        spine: [10, -6, 0], head: [-6, -4, 0],
        arm_upper_r: [-80, 0, 6], arm_lower_r: [-18, 0, 0], hand_r: [-8, 0, 0],
        arm_upper_l: [10, 0, -6], leg_upper_l: [4, 0, 0], leg_upper_r: [-6, 0, 0], leg_lower_r: [8, 0, 0],
      },
    },
    {
      frame: 5, lift: -0.012,
      joints: {
        spine: [12, -6, 0], head: [-5, -4, 0],
        arm_upper_r: [-74, 0, 6], arm_lower_r: [-12, 0, 0], hand_r: [14, 0, 0],
        arm_upper_l: [10, 0, -6], leg_upper_l: [4, 0, 0], leg_upper_r: [-6, 0, 0], leg_lower_r: [8, 0, 0],
      },
    },
    {
      frame: 7, lift: -0.006,
      joints: {
        spine: [6, -3, 0], head: [-3, -2, 0],
        arm_upper_r: [-40, 0, 4], arm_lower_r: [-20, 0, 0], hand_r: [6, 0, 0],
        arm_upper_l: [5, 0, -3],
      },
    },
    { frame: 9, joints: {} },
  ],
};
