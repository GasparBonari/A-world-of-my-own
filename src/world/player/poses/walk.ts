import type { PoseClip } from "../poseSampler";

export const walk: PoseClip = {
  duration: 12,
  frames: [
    {
      frame: 0,
      joints: {
        hips: [0, -5, 0], spine: [5, 10, 0], head: [-3, -5, 0],
        leg_upper_l: [-29, 0, 0], leg_lower_l: [9, 0, 0], foot_l: [13, 0, 0],
        leg_upper_r: [25, 0, 0], leg_lower_r: [10, 0, 0], foot_r: [-20, 0, 0],
        arm_upper_l: [19, 0, 0], arm_lower_l: [-12, 0, 0],
        arm_upper_r: [-21, 0, 0], arm_lower_r: [-18, 0, 0],
      },
    },
    {
      frame: 3, lift: 0.018,
      joints: {
        hips: [0, 0, 3], spine: [3, 0, -5], head: [-2, 0, 2],
        leg_upper_l: [0, 0, 0], leg_lower_l: [8, 0, 0], foot_l: [-8, 0, 0],
        leg_upper_r: [-13, 0, 0], leg_lower_r: [49, 0, 0], foot_r: [-17, 0, 0],
        arm_upper_l: [-4, 0, 0], arm_lower_l: [-13, 0, 0],
        arm_upper_r: [5, 0, 0], arm_lower_r: [-15, 0, 0],
      },
    },
    {
      frame: 6,
      joints: {
        hips: [0, 5, 0], spine: [5, -10, 0], head: [-3, 5, 0],
        leg_upper_l: [25, 0, 0], leg_lower_l: [10, 0, 0], foot_l: [-20, 0, 0],
        leg_upper_r: [-29, 0, 0], leg_lower_r: [9, 0, 0], foot_r: [13, 0, 0],
        arm_upper_l: [-21, 0, 0], arm_lower_l: [-18, 0, 0],
        arm_upper_r: [19, 0, 0], arm_lower_r: [-12, 0, 0],
      },
    },
    {
      frame: 9, lift: 0.018,
      joints: {
        hips: [0, 0, -3], spine: [3, 0, 5], head: [-2, 0, -2],
        leg_upper_l: [-13, 0, 0], leg_lower_l: [49, 0, 0], foot_l: [-17, 0, 0],
        leg_upper_r: [0, 0, 0], leg_lower_r: [8, 0, 0], foot_r: [-8, 0, 0],
        arm_upper_l: [5, 0, 0], arm_lower_l: [-15, 0, 0],
        arm_upper_r: [-4, 0, 0], arm_lower_r: [-13, 0, 0],
      },
    },
  ],
};
