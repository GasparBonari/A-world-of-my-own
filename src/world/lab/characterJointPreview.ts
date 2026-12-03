export const characterJoints = [
  ["root", "Root"],
  ["hips", "Hips"],
  ["spine", "Spine"],
  ["head", "Head"],
  ["arm_upper_l", "Left shoulder"],
  ["arm_lower_l", "Left elbow"],
  ["hand_l", "Left wrist"],
  ["arm_upper_r", "Right shoulder"],
  ["arm_lower_r", "Right elbow"],
  ["hand_r", "Right wrist"],
  ["leg_upper_l", "Left hip"],
  ["leg_lower_l", "Left knee"],
  ["foot_l", "Left ankle"],
  ["leg_upper_r", "Right hip"],
  ["leg_lower_r", "Right knee"],
  ["foot_r", "Right ankle"],
] as const;

export const jointAxes = ["x", "y", "z"] as const;
export const jointAngleLimit = 60;
export const restAngles = { x: 0, y: 0, z: 0 } as const;

export type CharacterJointPose = {
  joint: typeof characterJoints[number][0];
  angles: Record<typeof jointAxes[number], number>;
};

export function readCharacterJointPose(params: Pick<URLSearchParams, "get">): CharacterJointPose {
  const requestedJoint = params.get("joint");
  const joint = characterJoints.find(([id]) => id === requestedJoint);
  if (!joint) return { joint: "head", angles: restAngles };

  function angle(axis: typeof jointAxes[number]) {
    const degrees = Number(params.get(axis));
    if (!Number.isFinite(degrees)) return 0;
    return Math.max(-jointAngleLimit, Math.min(jointAngleLimit, Math.round(degrees)));
  }

  return { joint: joint[0], angles: { x: angle("x"), y: angle("y"), z: angle("z") } };
}
