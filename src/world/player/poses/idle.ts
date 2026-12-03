import type { PoseClip } from "../poseSampler";

export const idle: PoseClip = {
  duration: 48,
  frames: [
    { frame: 0, joints: {} },
    { frame: 8, joints: { spine: [-2, 0, 0], arm_upper_l: [0, 0, -3], arm_upper_r: [0, 0, 3] } },
    { frame: 16, joints: { head: [-2, 18, -4], spine: [0, 3, 0] } },
    { frame: 24, joints: { head: [-2, 18, -4], spine: [0, 3, 0] } },
    { frame: 32, joints: { head: [0, -6, 2], spine: [-2, -2, 0], arm_upper_l: [0, 0, -3], arm_upper_r: [0, 0, 3] } },
    { frame: 40, joints: {} },
  ],
};
