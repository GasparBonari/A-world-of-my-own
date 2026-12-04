import type { PoseClip } from "../poseSampler";
import { seated } from "./sit";

const { joints } = seated;

// Alternating forearm taps; the shoulders and head drift a little so the loop doesn't read as frozen.
export const typing: PoseClip = {
  duration: 8,
  frames: [
    { frame: 0, ...seated },
    {
      frame: 2, lift: seated.lift,
      joints: {
        ...joints, head: [-7, 4, 0],
        arm_upper_l: [-58, 0, 4], arm_lower_l: [-2, 0, 0], hand_l: [6, 0, 0],
        arm_upper_r: [-64, 0, -4], arm_lower_r: [-14, 0, 0], hand_r: [20, 0, 0],
      },
    },
    { frame: 4, lift: seated.lift, joints: { ...joints, spine: [9, -2, 0], head: [-6, -3, 0] } },
    {
      frame: 6, lift: seated.lift,
      joints: {
        ...joints, spine: [9, 2, 0], head: [-7, 2, 0],
        arm_upper_l: [-58, 0, 4], arm_lower_l: [-2, 0, 0], hand_l: [6, 0, 0],
        arm_upper_r: [-64, 0, -4], arm_lower_r: [-14, 0, 0], hand_r: [20, 0, 0],
      },
    },
  ],
};
