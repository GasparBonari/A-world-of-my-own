import type { CharacterPose, JointRotation } from "../../world/player/poseSampler";

type SnowboardPose = {
  label: string;
  rider: CharacterPose;
  // The board and rider tilt together in the rider's frame (+X toward the nose).
  tilt: JointRotation;
  height: number;
};

function plantedStance(lift: number, thigh: JointRotation, knee: JointRotation, ankle: JointRotation) {
  // The boot soles sit at 0.115 m over the snow, with 0.494 m between the bindings.
  const mirror = ([x, y, z]: JointRotation): JointRotation => [x, -y, -z];
  return {
    lift,
    joints: {
      leg_upper_l: thigh, leg_lower_l: knee, foot_l: ankle,
      leg_upper_r: mirror(thigh), leg_lower_r: mirror(knee), foot_r: mirror(ankle),
    },
  };
}

const ride = plantedStance(0.06, [-17.34, 4.03, -20.23], [42.14, 3.01, 7.79], [-21.8, -8.94, 12.28]);
const carve = plantedStance(0.014, [-30, 8.06, -23.73], [65.02, 6.15, 9.64], [-31.2, -6.2, 13.03]);
const crouch = plantedStance(-0.068, [-46.83, 14.32, -26.59], [95.04, 6.58, 6.02], [-42.19, -1.37, 19]);
const air = plantedStance(-0.108, [-54.45, 17.03, -26.7], [107.38, 3.22, 2.37], [-46.23, 1.26, 24.34]);

export const snowboardPoses = {
  ride: {
    label: "Ride",
    tilt: [0, 0, 0],
    height: 0,
    rider: {
      ...ride, joints: {
        ...ride.joints, spine: [9, 12, 4], head: [-8, 41, -4],
        arm_upper_l: [9, 0, -37], arm_lower_l: [-17, 0, -9],
        arm_upper_r: [-13, 0, 42], arm_lower_r: [-28, 0, 5],
      },
    },
  },
  "carve-left": {
    label: "Carve left",
    tilt: [-33, 0, 0],
    height: 0.121,
    rider: {
      ...carve, joints: {
        ...carve.joints, spine: [7, 24, 5], head: [17, 31, -8],
        arm_upper_l: [33, 0, -39], arm_lower_l: [-9, 0, -6],
        arm_upper_r: [-25, 0, 63], arm_lower_r: [-32, 0, 12],
      },
    },
  },
  "carve-right": {
    label: "Carve right",
    tilt: [33, 0, 0],
    height: 0.121,
    rider: {
      ...carve, joints: {
        ...carve.joints, spine: [14, 13, 12], head: [-19, 38, -7],
        arm_upper_l: [-42, 0, -34], arm_lower_l: [-13, 0, -9],
        arm_upper_r: [20, 0, 54], arm_lower_r: [-22, 0, 10],
      },
    },
  },
  crouch: {
    label: "Crouch",
    tilt: [0, 0, 0],
    height: 0,
    rider: {
      ...crouch, joints: {
        ...crouch.joints, spine: [37, 12, 4], head: [-29, 39, -7],
        arm_upper_l: [-32, 0, -25], arm_lower_l: [-44, 0, 7],
        arm_upper_r: [-28, 0, 27], arm_lower_r: [-40, 0, -8],
      },
    },
  },
  air: {
    label: "Air",
    tilt: [-6, 0, 8],
    height: 0.75,
    rider: {
      ...carve, joints: {
        ...carve.joints, spine: [22, 7, 4], head: [-13, 37, -5],
        arm_upper_l: [-12, 0, -74], arm_lower_l: [-16, 0, -8],
        arm_upper_r: [-17, 0, 80], arm_lower_r: [-25, 0, 5],
      },
    },
  },
  grab: {
    label: "Grab",
    tilt: [-24, 0, -36],
    height: 0.75,
    rider: {
      ...air, joints: {
        ...air.joints, spine: [86, -7, 24], head: [-47, 35, -20],
        arm_upper_l: [-72, 0, 2], arm_lower_l: [-4, 0, 0],
        arm_upper_r: [80, 0, -18], arm_lower_r: [-20, 0, 0],
      },
    },
  },
  spin: {
    label: "Spin",
    tilt: [12, 0, -14],
    height: 0.75,
    rider: {
      ...crouch, joints: {
        ...crouch.joints, spine: [30, -21, -9], head: [-19, 38, 6],
        arm_upper_l: [-42, 0, -16], arm_lower_l: [-55, 0, 29],
        arm_upper_r: [-55, 0, 18], arm_lower_r: [-47, 0, -27],
      },
    },
  },
  crash: {
    label: "Crash",
    tilt: [108, 0, 9],
    height: 0.824,
    rider: {
      ...carve, joints: {
        ...carve.joints, spine: [4, -10, -5], head: [-18, 30, 13],
        arm_upper_l: [-73, 0, -58], arm_lower_l: [-26, 0, -13],
        arm_upper_r: [-26, 0, 80], arm_lower_r: [-16, 0, 9],
      },
    },
  },
} as const satisfies Record<string, SnowboardPose>;

export type SnowboardPoseName = keyof typeof snowboardPoses;

export function isSnowboardPoseName(value: string | null): value is SnowboardPoseName {
  return value !== null && Object.hasOwn(snowboardPoses, value);
}
