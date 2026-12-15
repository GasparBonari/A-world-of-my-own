import type { Object3D } from "three";
import type { CharacterPose, JointRotation } from "../../world/player/poseSampler";

/**
 * The surfer's poses (9.2b). Each key places the rider's root, their joints and the board (`board_surf`, whose
 * origin is at its fin tips) in one surf frame. On the board, the frame's origin is the water surface under the
 * board's centre, +Z toward the nose. On foot (carry, wade) it is the ground under the rider, who faces +Z. Standing
 * riders keep the snowboarder's convention: the nose along the rider's +X, so the left foot leads (regular stance).
 * Like the island's clips, keys interpolate at 12 fps.
 */
type Vec3 = readonly [number, number, number];
type Joints = CharacterPose["joints"];
/** `rot` is in degrees, applied as yaw (Y), then pitch (X), then roll (Z): Euler order `YXZ`. */
export type SurfTransform = { at: Vec3; rot: JointRotation };
export const surfRotationOrder = "YXZ";

type Key = {
  frame: number;
  /** Board and rider lean together about the frame's origin, as on a carve. */
  tilt?: JointRotation;
  body: SurfTransform;
  joints: Joints;
  board: SurfTransform;
};

export type SurfClip = {
  label: string;
  duration: number;
  /** Plays once and holds the last key. */
  once?: boolean;
  /** In frame order, starting at frame 0. */
  keys: readonly [Key, ...Key[]];
};

export type SurfFrame = { tilt: JointRotation; body: SurfTransform; joints: Joints; board: SurfTransform };

/** The loaded board floats with its bottom just under the surface (the model's origin is 7.5 cm lower, at the fins). */
const float = -0.12;
/** Deck height above the water at the board's centre while floating. */
const deck = 0.086;
const floating: SurfTransform = { at: [0, float, 0], rot: [0, 0, 0] };

const mirror = ([x, y, z]: JointRotation): JointRotation => [x, -y, -z];

/** Both arms or both legs, the right mirroring the left. */
function pair(part: "arm" | "leg", upper: JointRotation, lower: JointRotation, end?: JointRotation): Joints {
  const tip = part === "arm" ? "hand" : "foot";
  return {
    [`${part}_upper_l`]: upper, [`${part}_lower_l`]: lower, [`${part}_upper_r`]: mirror(upper), [`${part}_lower_r`]: mirror(lower),
    ...end ? { [`${tip}_l`]: end, [`${tip}_r`]: mirror(end) } : {},
  };
}

// Prone: the root turns face down with the head toward the nose, belly on the deck and feet near the tail.
const prone = (lift = 0, roll = 0): SurfTransform => ({ at: [0, deck + 0.14 + lift, -0.93], rot: [90, 0, roll] });
const proneLegs: Joints = pair("leg", [0, 0, 3], [8, 0, 0], [84, 0, 0]);
/** Where the tail sits along the board, from its centre: a duck-dive pivots the board about it. */
const diveTail = -0.9;

/**
 * A duck-dive frame: the board's tail sunk `depth` metres and the board pitched nose down by `pitch` degrees about
 * the tail, with the prone rider carried on the deck so board and body sink and rise together. `lift` pitches the
 * body about the feet: negative raises the chest off the deck on straight arms.
 */
function diving(depth: number, pitch: number, lift: number): Pick<Key, "body" | "board"> {
  const angle = pitch * Math.PI / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  // Rotating about the board's origin moves the tail; shift the board so the tail stays where the dive put it.
  const board: Vec3 = [0, float - depth + diveTail * sin, diveTail * (1 - cos)];
  const [, y, z] = prone().at;
  const rider = [y - float, z] as const;
  return {
    board: { at: board, rot: [pitch, 0, 0] },
    body: {
      at: [0, board[1] + rider[0] * cos - rider[1] * sin, board[2] + rider[0] * sin + rider[1] * cos],
      rot: [90 + pitch + lift, 0, 0],
    },
  };
}

const archedBack: Joints = { spine: [-24, 0, 0], head: [-34, 0, 0] };

// The paddling arm, a quarter stroke apart: reach and catch, pull under the chest, exit at the hip, recover wide.
const stroke = [
  { upper: [-160, 0, -10], lower: [-14, 0, 0] },
  { upper: [-62, 0, -6], lower: [-38, 0, 0] },
  { upper: [18, 0, -22], lower: [-12, 0, 0] },
  { upper: [-88, 0, -78], lower: [-30, 0, 0] },
] as const satisfies readonly { upper: JointRotation; lower: JointRotation }[];

function paddleKey(frame: number, left: number): Key {
  const l = stroke[left];
  const r = stroke[(left + 2) % 4];
  return {
    frame,
    body: prone(0, left === 1 ? 4 : left === 3 ? -4 : 0),
    joints: {
      ...proneLegs, ...archedBack,
      arm_upper_l: l.upper, arm_lower_l: l.lower, arm_upper_r: mirror(r.upper), arm_lower_r: mirror(r.lower),
    },
    board: floating,
  };
}

// Standing: the snowboarder's planted stance, soles on the deck, feet across the stringer over the back half.
function stance(lift: number, thigh: JointRotation, knee: JointRotation, ankle: JointRotation) {
  return {
    // The stance's soles sit 0.115 m above its root.
    body: { at: [0, deck - 0.115 + lift, -0.32], rot: [0, -90, 0] } satisfies SurfTransform,
    legs: {
      leg_upper_l: thigh, leg_lower_l: knee, foot_l: ankle,
      leg_upper_r: mirror(thigh), leg_lower_r: mirror(knee), foot_r: mirror(ankle),
    } satisfies Joints,
  };
}

const ride = stance(0.06, [-17.34, 4.03, -20.23], [42.14, 3.01, 7.79], [-21.8, -8.94, 12.28]);
const carve = stance(0.014, [-30, 8.06, -23.73], [65.02, 6.15, 9.64], [-31.2, -6.2, 13.03]);
const low = stance(-0.068, [-46.83, 14.32, -26.59], [95.04, 6.58, 6.02], [-42.19, -1.37, 19]);

const standJoints: Joints = {
  ...ride.legs, spine: [12, 14, 4], head: [-10, 44, -4],
  // The leading arm points down the line toward the nose; the trailing arm balances behind.
  arm_upper_l: [10, 0, -48], arm_lower_l: [-20, 0, -8],
  arm_upper_r: [-24, 0, 58], arm_lower_r: [-24, 0, 6],
};
const crouchJoints: Joints = {
  ...low.legs, spine: [40, 12, 4], head: [-32, 40, -7],
  arm_upper_l: [-30, 0, -32], arm_lower_l: [-40, 0, 6],
  arm_upper_r: [-36, 0, 34], arm_lower_r: [-36, 0, -8],
};

// Seated astride, a little behind the centre so the nose lifts; the shins hang in the water.
const seated: SurfTransform = { at: [0, deck - 0.5, -0.2], rot: [0, 0, 0] };
const seatedBoard: SurfTransform = { at: [0, float - 0.03, 0], rot: [-9, 0, 0] };
const straddle: Joints = pair("leg", [-62, 0, -26], [78, 0, 0], [24, 0, 0]);

// On foot, the board rides on its rail under the right arm (the joints' `_l` side, at −X): deck to the hip, nose
// forward and a little up, fins out.
const carried: SurfTransform = { at: [-0.47, 0.71, 0.08], rot: [-7, 0, -90] };
const carryArm: Joints = { arm_upper_l: [-6, 0, -34], arm_lower_l: [-34, 0, 30], hand_l: [0, 0, 22] };

function walkKey(frame: number, swing: number, kneeLift: number, extra: Joints, board: SurfTransform, lift = 0): Key {
  return {
    frame,
    body: { at: [0, lift, 0], rot: [0, 0, 0] },
    joints: {
      hips: [0, -5 * swing, 0], spine: [5, 10 * swing, 3],
      leg_upper_l: [-29 * swing - kneeLift, 0, 0], leg_lower_l: [9 + kneeLift * 1.6, 0, 0], foot_l: [13 * swing, 0, 0],
      leg_upper_r: [25 * swing - kneeLift * 0.2, 0, 0], leg_lower_r: [10, 0, 0], foot_r: [-20 * swing, 0, 0],
      ...extra,
    },
    board,
  };
}

function mirrorStep(key: Key, frame: number): Key {
  const { leg_upper_l, leg_lower_l, foot_l, leg_upper_r, leg_lower_r, foot_r, ...rest } = key.joints;
  return {
    ...key, frame,
    joints: {
      ...rest, hips: mirror(rest.hips ?? [0, 0, 0]), spine: [5, -(rest.spine?.[1] ?? 0), 3],
      leg_upper_l: leg_upper_r, leg_lower_l: leg_lower_r, foot_l: foot_r,
      leg_upper_r: leg_upper_l, leg_lower_r: leg_lower_l, foot_r: foot_l,
    },
  };
}

const carryStep = walkKey(0, 1, 0, { ...carryArm, arm_upper_r: [-21, 0, 0], arm_lower_r: [-18, 0, 0] }, carried);
const carryPass = walkKey(3, 0, 18, { ...carryArm, arm_upper_r: [5, 0, 0], arm_lower_r: [-15, 0, 0] }, carried, 0.018);

// Running with the board: the island run's stride with less lean and twist, so the board stays tucked under the arm
// and rises and falls with the body. The free arm pumps.
function carryRunKey(frame: number, side: 1 | -1, lift: number, legs: Joints, pump: number): Key {
  return {
    frame,
    body: { at: [0, lift, 0], rot: [0, 0, 0] },
    joints: {
      hips: [0, -5 * side, 0], spine: [9, 6 * side, 0], head: [-6, -3 * side, 0],
      ...legs, ...carryArm, arm_upper_r: [pump, 0, 4], arm_lower_r: [-44, 0, 0],
    },
    board: { at: [carried.at[0], carried.at[1] + lift, carried.at[2]], rot: carried.rot },
  };
}
const runStrike: Joints = {
  leg_upper_l: [-33, 0, 0], leg_lower_l: [20, 0, 0], foot_l: [6, 0, 0],
  leg_upper_r: [24, 0, 0], leg_lower_r: [52, 0, 0], foot_r: [-43, 0, 0],
};
const runFlight: Joints = {
  leg_upper_l: [26, 0, 0], leg_lower_l: [12, 0, 0], foot_l: [-16, 0, 0],
  leg_upper_r: [-49, 0, 0], leg_lower_r: [49, 0, 0], foot_r: [-4, 0, 0],
};
const swapLegs = ({ leg_upper_l, leg_lower_l, foot_l, leg_upper_r, leg_lower_r, foot_r }: Joints): Joints =>
  ({ leg_upper_l: leg_upper_r, leg_lower_l: leg_lower_r, foot_l: foot_r, leg_upper_r: leg_upper_l, leg_lower_r: leg_lower_l, foot_r: foot_l });

// Wading: high, slow steps behind the floating board, both hands on its rails near the tail.
const pushed: SurfTransform = { at: [0, 0.42, 1.02], rot: [-4, 0, 0] };
const wadeArms: Joints = pair("arm", [-58, 0, -14], [-14, 0, 0]);
const wadeStep = walkKey(0, 0.8, 22, wadeArms, pushed);
const wadePass = walkKey(4, 0, 46, wadeArms, pushed, 0.03);

export const restingCarry: SurfFrame = {
  tilt: [0, 0, 0], body: { at: [0, 0, 0], rot: [0, 0, 0] }, joints: carryArm, board: carried,
};

export const restingPaddle: SurfFrame = {
  tilt: [0, 0, 0], body: prone(), board: floating,
  joints: { ...proneLegs, ...archedBack, ...pair("arm", [-95, 0, -18], [-52, 0, 0]) },
};

export const surfPoses = {
  carry: {
    label: "Carry",
    duration: 12,
    keys: [carryStep, carryPass, { ...mirrorStep(carryStep, 6), joints: {
      ...mirrorStep(carryStep, 6).joints, arm_upper_r: [19, 0, 0], arm_lower_r: [-12, 0, 0],
    } }, mirrorStep(carryPass, 9)],
  },
  "carry-run": {
    label: "Carry and run",
    duration: 8,
    keys: [
      carryRunKey(0, 1, -0.02, runStrike, -34),
      carryRunKey(2, 1, 0.07, runFlight, 14),
      carryRunKey(4, -1, -0.02, swapLegs(runStrike), 30),
      carryRunKey(6, -1, 0.07, swapLegs(runFlight), -20),
    ],
  },
  wade: {
    label: "Wade",
    duration: 16,
    keys: [wadeStep, wadePass, mirrorStep(wadeStep, 8), mirrorStep(wadePass, 12)],
  },
  paddle: {
    label: "Paddle",
    duration: 12,
    keys: [paddleKey(0, 0), paddleKey(3, 1), paddleKey(6, 2), paddleKey(9, 3)],
  },
  "duck-dive": {
    label: "Duck-dive",
    duration: 20,
    once: true,
    keys: [
      // Both hands take the rails at the chest.
      { frame: 0, body: prone(), joints: { ...proneLegs, ...archedBack, ...pair("arm", [-64, 0, -28], [-62, 0, 0]) }, board: floating },
      // Straight arms drive the nose under; the head and chest go down with it while the tail stays up.
      { frame: 3, ...diving(0.02, 32, -6),
        joints: { ...proneLegs, spine: [-30, 0, 0], head: [-26, 0, 0], ...pair("arm", [-96, 0, -12], [0, 0, 0]) } },
      // A knee on the tail sinks the rest of the board, hips and legs following the front down.
      { frame: 7, ...diving(0.5, 18, -4),
        joints: { spine: [-8, 0, 0], head: [-20, 0, 0], ...pair("arm", [-92, 0, -10], [-6, 0, 0]),
          leg_upper_l: [0, 0, 3], leg_lower_l: [24, 0, 0], foot_l: [72, 0, 0],
          leg_upper_r: [-82, 0, -3], leg_lower_r: [112, 0, 0], foot_r: [60, 0, 0] } },
      // Under the wave, flat and tucked to the board.
      { frame: 11, ...diving(0.86, 0, 0),
        joints: { ...proneLegs, spine: [6, 0, 0], head: [-10, 0, 0], ...pair("arm", [-98, 0, -14], [-30, 0, 0]) } },
      // The nose comes up first and the rider rises with the board.
      { frame: 15, ...diving(0.45, -22, 6),
        joints: { ...proneLegs, spine: [-12, 0, 0], head: [-26, 0, 0], ...pair("arm", [-90, 0, -16], [-24, 0, 0]) } },
      { frame: 19, body: prone(), joints: { ...proneLegs, ...archedBack, ...pair("arm", [-64, 0, -28], [-62, 0, 0]) }, board: floating },
    ],
  },
  sit: {
    label: "Sit",
    duration: 1,
    keys: [{
      frame: 0, body: seated, board: seatedBoard,
      joints: { ...straddle, spine: [6, 0, 0], head: [-6, 0, 0], ...pair("arm", [-22, 0, -16], [-34, 0, 0]) },
    }],
  },
  "sit-turn": {
    label: "Sit and turn",
    duration: 1,
    keys: [{
      // Sliding back sinks the tail so the board pivots; one hand sweeps the water, the legs eggbeat.
      frame: 0,
      body: { at: [0.02, deck - 0.66, -0.52], rot: [0, 18, 0] },
      board: { at: [0, float - 0.16, 0], rot: [-28, 0, 0] },
      joints: {
        spine: [-14, 16, 0], head: [-4, 14, 0],
        leg_upper_l: [-84, 0, -22], leg_lower_l: [64, 0, 0], foot_l: [24, 0, 0],
        leg_upper_r: [-30, 0, 30], leg_lower_r: [96, 0, 0], foot_r: [24, 0, 0],
        arm_upper_l: [-38, 0, -72], arm_lower_l: [-22, 0, 0],
        arm_upper_r: [-26, 0, 16], arm_lower_r: [-38, 0, 0],
      },
    }],
  },
  "pop-up": {
    label: "Pop-up",
    duration: 9,
    once: true,
    keys: [
      // Palms flat beside the chest.
      { frame: 0, body: prone(), joints: { ...proneLegs, ...archedBack, ...pair("arm", [-38, 0, -34], [-96, 0, 0]) }, board: floating },
      // Press up on straight arms, hips still on the deck.
      { frame: 2, body: prone(0.05), joints: { ...proneLegs, spine: [-46, 0, 0], head: [-24, 0, 0], ...pair("arm", [-84, 0, -12], [-4, 0, 0]) },
        board: floating },
      // Spring the feet under the body, turning side-on.
      { frame: 4, body: { at: [0, deck + 0.26, -0.46], rot: [46, -56, 0] },
        joints: { spine: [-10, 0, 0], head: [-26, 30, 0], ...pair("arm", [-70, 0, -14], [-10, 0, 0]),
          ...pair("leg", [-96, 0, -10], [120, 0, 0], [30, 0, 0]) },
        board: floating },
      // Land low in the stance, then rise.
      { frame: 6, tilt: [0, 0, 0], body: low.body, joints: crouchJoints, board: floating },
      { frame: 8, body: ride.body, joints: standJoints, board: floating },
    ],
  },
  stand: { label: "Stand", duration: 1, keys: [{ frame: 0, body: ride.body, joints: standJoints, board: floating }] },
  "carve-left": {
    label: "Carve left (heelside)",
    duration: 1,
    keys: [{
      frame: 0, tilt: [0, 0, -30], body: carve.body, board: floating,
      joints: {
        ...carve.legs, spine: [4, 26, 6], head: [16, 34, -8],
        arm_upper_l: [36, 0, -42], arm_lower_l: [-8, 0, -6],
        arm_upper_r: [-28, 0, 66], arm_lower_r: [-30, 0, 12],
      },
    }],
  },
  "carve-right": {
    label: "Carve right (toeside)",
    duration: 1,
    keys: [{
      frame: 0, tilt: [0, 0, 30], body: carve.body, board: floating,
      joints: {
        ...carve.legs, spine: [22, 12, 12], head: [-22, 40, -7],
        // The trailing hand drags in the face.
        arm_upper_l: [-46, 0, -30], arm_lower_l: [-16, 0, -9],
        arm_upper_r: [18, 0, 58], arm_lower_r: [-22, 0, 10],
      },
    }],
  },
  crouch: { label: "Crouch", duration: 1, keys: [{ frame: 0, body: low.body, joints: crouchJoints, board: floating }] },
  wipeout: {
    label: "Wipeout",
    duration: 11,
    once: true,
    keys: [
      { frame: 0, body: ride.body, joints: standJoints, board: floating },
      // Off balance over the heels, arms thrown up.
      { frame: 3, tilt: [0, 0, -16], body: { at: [0, deck - 0.02, -0.34], rot: [-22, -90, 0] },
        joints: { ...ride.legs, spine: [-20, 10, 0], head: [-6, 30, 0], ...pair("arm", [-150, 0, -40], [-20, 0, 0]) },
        board: floating },
      // Thrown backward off the board, which skids away.
      { frame: 6, body: { at: [-0.25, deck + 0.22, -0.5], rot: [-64, -90, 24] },
        joints: { spine: [-26, 0, 0], head: [-10, 10, 0], ...pair("arm", [-160, 0, -70], [-30, 0, 0]),
          ...pair("leg", [-40, 0, -14], [50, 0, 0], [20, 0, 0]) },
        board: { at: [-0.5, float + 0.18, 0.2], rot: [0, 24, 70] } },
      // Under the whitewater.
      { frame: 8, body: { at: [0.1, -1.55, -0.55], rot: [-40, -90, 10] },
        joints: { spine: [-10, 0, 0], head: [-10, 0, 0], ...pair("arm", [-120, 0, -50], [-30, 0, 0]),
          ...pair("leg", [-30, 0, -12], [40, 0, 0], [20, 0, 0]) },
        board: { at: [-0.8, 0.02, 0.3], rot: [0, 28, 130] } },
      // Surfaced, treading water by the board, which floats fins up (its origin is at the fin tips).
      { frame: 10, body: { at: [0.5, -0.95, -0.5], rot: [0, -90, 0] },
        joints: { spine: [4, 0, 0], head: [-8, 0, 0], ...pair("arm", [-30, 0, -50], [-30, 0, 0]),
          ...pair("leg", [-34, 0, -16], [56, 0, 0], [20, 0, 0]) },
        board: { at: [-0.95, 0.1, 0.35], rot: [0, 30, 180] } },
    ],
  },
} as const satisfies Record<string, SurfClip>;

export type SurfPoseName = keyof typeof surfPoses;

/** A paddler starts prone and climbs back aboard after the tail washes sideways. */
export const paddleWipeout: SurfClip = {
  label: "Washed off the board", duration: 15, once: true,
  keys: [
    { ...restingPaddle, frame: 0 },
    { ...surfPoses.wipeout.keys[2], frame: 4 },
    { ...surfPoses.wipeout.keys[3], frame: 7 },
    { ...surfPoses.wipeout.keys[4], frame: 10 },
    { ...restingPaddle, frame: 14 },
  ],
};

export function isSurfPoseName(value: string | null): value is SurfPoseName {
  return value !== null && Object.hasOwn(surfPoses, value);
}

const zero: JointRotation = [0, 0, 0];
const lerp3 = (a: Vec3, b: Vec3, t: number): [number, number, number] =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function mixKeys(a: Key, b: Key, t: number): SurfFrame {
  const joints: Partial<Record<keyof Joints, JointRotation>> = {};
  const ids = new Set([...Object.keys(a.joints), ...Object.keys(b.joints)] as (keyof Joints)[]);
  for (const id of ids) joints[id] = lerp3(a.joints[id] ?? zero, b.joints[id] ?? zero, t);
  return {
    tilt: lerp3(a.tilt ?? zero, b.tilt ?? zero, t),
    body: { at: lerp3(a.body.at, b.body.at, t), rot: lerp3(a.body.rot, b.body.rot, t) },
    joints,
    board: { at: lerp3(a.board.at, b.board.at, t), rot: lerp3(a.board.rot, b.board.rot, t) },
  };
}

/** Eases one sampled frame into another, as a clip change blends over a couple of frames. */
export function mixSurfFrames(from: SurfFrame, to: SurfFrame, t: number): SurfFrame {
  return mixKeys({ frame: 0, ...from }, { frame: 1, ...to }, t);
}

const radians = Math.PI / 180;
function place(node: Object3D, { at, rot }: SurfTransform) {
  node.position.set(at[0], at[1], at[2]);
  node.rotation.set(rot[0] * radians, rot[1] * radians, rot[2] * radians, surfRotationOrder);
}

/** Poses the rider's nested groups: the frame (tilt), then the body and the board inside it. */
export function placeSurfRig(rig: { frame: Object3D; body: Object3D; board: Object3D }, pose: SurfFrame) {
  place(rig.frame, { at: [0, 0, 0], rot: pose.tilt });
  place(rig.body, pose.body);
  place(rig.board, pose.board);
}

/** A clip's frame, stepped at whole frames like the island's clips. Looping clips blend their last key into the first. */
export function sampleSurfPose(clip: SurfClip, frame: number): SurfFrame {
  const step = clip.once ? Math.max(0, Math.min(Math.floor(frame), clip.duration - 1)) : Math.floor(frame) % clip.duration;
  const { keys } = clip;
  for (let index = 1; index < keys.length; index++) {
    if (step < keys[index].frame) {
      const from = keys[index - 1];
      return mixKeys(from, keys[index], (step - from.frame) / (keys[index].frame - from.frame));
    }
  }
  const last = keys[keys.length - 1];
  if (clip.once || keys.length === 1) return mixKeys(last, last, 0);
  return mixKeys(last, keys[0], (step - last.frame) / (clip.duration - last.frame));
}
