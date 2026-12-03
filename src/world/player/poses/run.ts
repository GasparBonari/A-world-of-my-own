import type { PoseClip } from "../poseSampler";

export const run: PoseClip = {
  duration: 8,
  frames: [
    {
      frame: 0, lift: -0.024,
      joints: {
        hips: [0, -8, 0], spine: [18, 14, 0], head: [-10, -6, 0],
        leg_upper_l: [-33, 0, 0], leg_lower_l: [20, 0, 0], foot_l: [6, 0, 0],
        leg_upper_r: [24, 0, 0], leg_lower_r: [52, 0, 0], foot_r: [-43, 0, 0],
        arm_upper_l: [30, 0, -4], arm_lower_l: [-39, 0, 0],
        arm_upper_r: [-34, 0, 4], arm_lower_r: [-45, 0, 0],
      },
    },
    {
      frame: 2, lift: 0.085,
      joints: {
        hips: [0, 0, 2], spine: [16, 0, -4], head: [-9, 0, 2],
        leg_upper_l: [26, 0, 0], leg_lower_l: [12, 0, 0], foot_l: [-16, 0, 0],
        leg_upper_r: [-49, 0, 0], leg_lower_r: [49, 0, 0], foot_r: [-4, 0, 0],
        arm_upper_l: [-20, 0, -4], arm_lower_l: [-42, 0, 0],
        arm_upper_r: [14, 0, 4], arm_lower_r: [-42, 0, 0],
      },
    },
    {
      frame: 4, lift: -0.024,
      joints: {
        hips: [0, 8, 0], spine: [18, -14, 0], head: [-10, 6, 0],
        leg_upper_l: [24, 0, 0], leg_lower_l: [52, 0, 0], foot_l: [-43, 0, 0],
        leg_upper_r: [-33, 0, 0], leg_lower_r: [20, 0, 0], foot_r: [6, 0, 0],
        arm_upper_l: [-34, 0, -4], arm_lower_l: [-45, 0, 0],
        arm_upper_r: [30, 0, 4], arm_lower_r: [-39, 0, 0],
      },
    },
    {
      frame: 6, lift: 0.085,
      joints: {
        hips: [0, 0, -2], spine: [16, 0, 4], head: [-9, 0, -2],
        leg_upper_l: [-49, 0, 0], leg_lower_l: [49, 0, 0], foot_l: [-4, 0, 0],
        leg_upper_r: [26, 0, 0], leg_lower_r: [12, 0, 0], foot_r: [-16, 0, 0],
        arm_upper_l: [14, 0, -4], arm_lower_l: [-42, 0, 0],
        arm_upper_r: [-20, 0, 4], arm_lower_r: [-42, 0, 0],
      },
    },
  ],
};
