import { box, joint, merge, mesh, model, paint, smooth, type ModelNode, type Params } from "../lib/mw";

type Point = readonly [x: number, y: number, z: number];
type Section = readonly [y: number, halfWidth: number, halfDepth: number, x?: number, z?: number];
type Swatch = Parameters<typeof mesh>[2]["color"];

const perimeter = [
  [-0.58, 1], [0.58, 1], [1, 0.48], [1, -0.48],
  [0.58, -1], [-0.58, -1], [-1, -0.48], [-1, 0.48],
] as const;
const hexagon = [[-0.58, 1], [0.58, 1], [1, 0], [0.58, -1], [-0.58, -1], [-1, 0]] as const;

function shape(parent: ModelNode, name: string, sections: readonly Section[], color: Swatch,
  { hem, sides = 8, open }: { hem?: readonly number[]; sides?: 6 | 8; open?: "top" | "bottom" } = {}) {
  const profile = sides === 6 ? hexagon : perimeter;
  const size = profile.length;
  const positions = sections.flatMap(([y, w, d, x = 0, z = 0], layer) =>
    profile.map(([u, v], i): Point => [x + w * u, y + (layer === 0 ? hem?.[i] ?? 0 : 0), z + d * v]),
  );
  const faces: Point[] = [];
  for (let layer = 1; layer < sections.length; layer++) {
    const bottom = (layer - 1) * size;
    const top = layer * size;
    for (let i = 0; i < size; i++) {
      const next = (i + 1) % size;
      faces.push([bottom + i, bottom + next, top + next], [bottom + i, top + next, top + i]);
    }
  }
  const last = positions.length - size;
  for (let i = 1; i < size - 1; i++) {
    if (open !== "bottom") faces.push([0, i + 1, i]);
    if (open !== "top") faces.push([last, last + i, last + i + 1]);
  }
  return mesh(parent, name, { positions, faces, color });
}

const cheeks: readonly Section[] = [
  [0.018, 0.195, 0.173, 0, 0.028],
  [0.105, 0.294, 0.228, 0, 0.016],
  [0.41, 0.313, 0.244, 0, 0.010],
  [0.543, 0.238, 0.195, 0, -0.014],
];

function facialMark(head: ModelNode, name: string, points: readonly (readonly [number, number])[], color: Swatch) {
  // The marks ride just above the front cheek plane, with the same slope.
  const positions = points.map(([x, y]): Point => [x, y, 0.254 + (y - 0.105) * 0.01 / 0.305]);
  const faces = positions.slice(2).map((_, i): Point => [0, i + 1, i + 2]);
  return mesh(head, name, { positions, faces, color });
}

function lock(head: ModelNode, name: string, [root, bend, tip]: readonly [Point, Point, Point],
  [spanX, spanY]: readonly [number, number], color: Swatch) {
  const winding = Math.sign(spanX * (bend[1] - root[1]) - spanY * (bend[0] - root[0]));
  const dx = spanX * winding;
  const dy = spanY * winding;

  // A broad root and an offset ridge give each swept lock a narrow, closed tip.
  const positions: Point[] = [
    [root[0] - dx, root[1] - dy, root[2]],
    [root[0] + dx, root[1] + dy, root[2]],
    [root[0], root[1], root[2] - 0.06],
    [bend[0] - 0.68 * dx, bend[1] - 0.68 * dy, bend[2]],
    [bend[0] + 0.68 * dx, bend[1] + 0.68 * dy, bend[2]],
    [bend[0], bend[1], bend[2] + 0.053],
    tip,
  ];
  return smooth(mesh(head, name, {
    positions,
    faces: [[0, 2, 1], [0, 1, 5], [0, 5, 3], [1, 4, 5], [3, 5, 6], [5, 4, 6],
      [0, 3, 2], [1, 2, 4], [2, 3, 6], [2, 6, 4]],
    color,
  }));
}

function addExpressions(head: ModelNode, snow: boolean) {
  for (const expression of ["neutral", "grin", "focused"] as const) {
    if (snow && expression !== "neutral") continue;
    const firstMark = head.children.length;
    for (const [side, sign] of [["l", -1], ["r", 1]] as const) {
      const x = sign * 0.109;
      const offset = expression === "focused" ? sign * 0.022 : 0;
      if (expression === "grin") {
        facialMark(head, `eye_${side}_outer`, [
          [x - 0.044, 0.214], [x, 0.249], [x, 0.286], [x - 0.037, 0.255],
        ], "outline_0");
        facialMark(head, `eye_${side}_inner`, [
          [x, 0.249], [x + 0.044, 0.214], [x + 0.037, 0.255], [x, 0.286],
        ], "outline_0");
      } else {
        const bottom = expression === "focused" ? 0.212 : 0.181;
        facialMark(head, `eye_${side}`, [
          [x - 0.021, bottom], [x + 0.021, bottom], [x + 0.034, bottom + 0.016],
          [x + 0.034, 0.281 + offset], [x - 0.034, 0.281 - offset], [x - 0.034, bottom + 0.016],
        ], "outline_0");
      }
      facialMark(head, `brow_${side}`, [
        [x - 0.044, 0.311 - offset], [x + 0.044, 0.311 + offset],
        [x + 0.034, 0.345 + offset], [x - 0.034, 0.345 - offset],
      ], "hair_0");
    }

    if (expression === "grin") {
      facialMark(head, "mouth", [
        [-0.08, 0.171], [-0.053, 0.12], [0.053, 0.12], [0.08, 0.171],
      ], "outline_0");
    } else if (expression === "focused") {
      facialMark(head, "mouth", [
        [-0.05, 0.128], [0.05, 0.128], [0.041, 0.154], [-0.041, 0.154],
      ], "skin_0");
    } else {
      facialMark(head, "mouth", [[-0.042, 0.122], [0.042, 0.122], [0.042, 0.148], [-0.042, 0.148]], "skin_0");
      facialMark(head, "mouth_l", [[-0.071, 0.154], [-0.042, 0.122], [-0.042, 0.148], [-0.065, 0.174]], "skin_0");
      facialMark(head, "mouth_r", [[0.042, 0.122], [0.071, 0.154], [0.065, 0.174], [0.042, 0.148]], "skin_0");
    }
    merge(head, `face_${expression}`, head.children.slice(firstMark));
  }
}

function addHelmet(head: ModelNode) {
  const shell = smooth(shape(head, "helmet", [
    [0.273, 0.326, 0.258, 0, -0.02],
    [0.354, 0.351, 0.285, 0, -0.01],
    [0.525, 0.328, 0.267, 0, -0.017],
    [0.667, 0.171, 0.142, 0, -0.03],
  ], "metal_0", { hem: [0.09, 0.09, -0.037, -0.017, 0.017, 0.017, -0.017, -0.037] }));
  paint(shell, "metal_1", ({ normal }) => normal[1] > 0.7);
  shape(head, "goggle_strap", [
    [0.247, 0.318, 0.265, 0, -0.018], [0.313, 0.342, 0.278, 0, -0.017],
  ], "outline_0");
  shape(head, "goggle_frame", [
    [0.163, 0.177, 0.067, 0, 0.239], [0.207, 0.251, 0.103, 0, 0.238],
    [0.331, 0.255, 0.096, 0, 0.24], [0.368, 0.194, 0.075, 0, 0.233],
  ], "outline_0");
  const lens = shape(head, "goggle_lens", [
    [0.192, 0.172, 0.034, 0, 0.317], [0.221, 0.224, 0.048, 0, 0.327],
    [0.314, 0.225, 0.045, 0, 0.321], [0.344, 0.181, 0.04, 0, 0.292],
  ], "mustard_2");
  paint(lens, "mustard_3", ({ normal }) => normal[1] > 0.3);
}

function addHead(head: ModelNode, snow: boolean) {
  // The headgear caps the open cheeks and the cheeks enclose the neck.
  const face = smooth(shape(head, "cheeks", cheeks, "skin_3", { open: "top" }));
  paint(face, "skin_2", ({ normal }) => normal[1] < -0.3);
  smooth(shape(head, "neck", [
    [-0.125, 0.103, 0.085], [0.116, 0.117, 0.105],
  ], "skin_2", { sides: 6, open: "top" }));

  for (const [side, sign] of [["l", -1], ["r", 1]] as const) {
    const x = sign * 0.297;
    smooth(shape(head, `ear_${side}`, snow ? [
      [0.113, 0.042, 0.045, x, 0.115], [0.224, 0.06, 0.058, x, 0.121],
    ] : [
      [0.113, 0.044, 0.046, x, 0.115],
      [0.177, 0.07, 0.059, x + sign * 0.01, 0.124],
      [0.238, 0.036, 0.04, x, 0.111],
    ], "skin_3", { sides: 6 }));
  }

  if (snow) {
    addHelmet(head);
  } else {
    addHair(head);
  }
  merge(head, "head", head.children);
  addExpressions(head, snow);
}

function addHair(head: ModelNode) {
  smooth(shape(head, "crown", [
    [0.208, 0.33, 0.24, 0, -0.034], [0.463, 0.351, 0.277, 0, -0.016],
    [0.555, 0.32, 0.275, -0.017, -0.02],
    [0.671, 0.148, 0.14, 0.027, -0.049],
  ], "hair_1", { hem: [0.23, 0.202, 0.105, 0.012, -0.01, -0.018, -0.006, 0.079] }));
  smooth(shape(head, "mullet", [
    [0.021, 0.237, 0.061, 0, -0.21], [0.093, 0.299, 0.111, 0, -0.204],
    [0.257, 0.308, 0.144, 0, -0.192],
  ], "hair_1", { hem: [0.041, 0.05, 0.03, -0.012, 0.035, -0.001, -0.012, 0.032] }));

  lock(head, "swept_crown", [[0.17, 0.613, 0.087], [-0.13, 0.658, 0.145], [-0.351, 0.6, 0.121]], [0.012, 0.075], "hair_2");
  lock(head, "crown_tip", [[0.109, 0.601, -0.016], [0.027, 0.689, 0.02], [-0.103, 0.731, -0.046]], [0.104, 0.007], "hair_2");
  lock(head, "left_sweep", [[0.133, 0.592, 0.22], [-0.174, 0.523, 0.283], [-0.418, 0.423, 0.253]], [0.041, 0.09], "hair_2");
  lock(head, "left_fringe", [[0.153, 0.578, 0.255], [-0.117, 0.465, 0.309], [-0.318, 0.332, 0.264]], [0.058, 0.08], "hair_2");
  lock(head, "centre_fringe", [[0.228, 0.573, 0.207], [0.111, 0.47, 0.301], [-0.044, 0.35, 0.282]], [0.061, 0.083], "hair_2");
  lock(head, "right_fringe", [[0.233, 0.59, 0.174], [0.294, 0.449, 0.228], [0.328, 0.278, 0.184]], [0.062, 0.018], "hair_2");
  lock(head, "right_sweep", [[0.234, 0.554, 0.019], [0.324, 0.503, 0.017], [0.385, 0.435, -0.025]], [0.019, 0.061], "hair_2");
  lock(head, "mullet_l", [[-0.186, 0.241, -0.219], [-0.255, 0.107, -0.24], [-0.318, 0.032, -0.276]], [0.06, -0.012], "hair_1");
  lock(head, "mullet_r", [[0.205, 0.24, -0.221], [0.256, 0.119, -0.246], [0.321, 0.061, -0.28]], [0.064, 0.007], "hair_1");
}

type Outfit = "explore" | "snow" | "surf";

const backpackColor = "water_1";
const boardshorts = "water_0";

/** The surfer's bare torso: the tee's silhouette, a little slimmer, in skin with a shaded underside. */
function addBareTorso(spine: ModelNode) {
  const torso = smooth(shape(spine, "chest", [
    [-0.07, 0.205, 0.134, 0, 0.006], [0.009, 0.218, 0.146], [0.243, 0.19, 0.134],
    [0.365, 0.226, 0.13], [0.438, 0.126, 0.092],
  ], "skin_3"));
  paint(torso, "skin_2", ({ normal }) => normal[1] < -0.4);
  merge(spine, "torso", spine.children);
}

/** A bare calf and foot. The sole sits where the sneaker's does, so poses keep their ground contact. */
function addBareLeg(thigh: ModelNode, side: "l" | "r", sign: number) {
  const knee = joint(thigh, `leg_lower_${side}`, { at: [sign * 0.01, -0.199, 0] });
  smooth(shape(knee, `leg_lower_${side}`, [
    [-0.298, 0.058, 0.061], [0.065, 0.079, 0.072],
  ], "skin_3", { sides: 6, open: "bottom" }));
  const ankle = joint(knee, `foot_${side}`, { at: [0, -0.279, 0] });
  const toe = sign * 0.014;
  const foot = smooth(shape(ankle, `foot_${side}`, [
    [-0.127, 0.082, 0.155, toe, 0.06], [-0.088, 0.09, 0.164, toe, 0.064],
    [-0.035, 0.074, 0.112, toe, 0.034], [0.012, 0.06, 0.066],
  ], "skin_3"));
  paint(foot, "skin_2", ({ normal }) => normal[1] < -0.5);
}

// Each section gives the centre and half-width vector of the padded webbing.
const strapSections = [
  [0.111, 0.321, -0.212, 0.035, 0],
  [0.125, 0.411, -0.098, 0.047, 0],
  [0.130, 0.436, 0.078, 0.046, 0],
  [0.143, 0.350, 0.164, 0.046, 0],
  [0.164, 0.123, 0.175, 0.043, 0.009],
  [0.218, 0.043, 0.063, 0.020, 0.032],
  [0.148, 0.085, -0.203, 0.018, 0.025],
] as const;

function addStrap(spine: ModelNode, side: string, sign: number) {
  const positions = strapSections.flatMap(([x, y, z, width, rise], i): Point[] => {
    const [prevX, prevY, prevZ] = strapSections[Math.max(0, i - 1)];
    const [nextX, nextY, nextZ] = strapSections[Math.min(strapSections.length - 1, i + 1)];
    const dy = nextY - prevY;
    const dz = nextZ - prevZ;
    // The width rolls upright as the lower webbing turns around the ribcage.
    const nx = -dz * rise * sign;
    const ny = dz * width;
    const nz = (nextX - prevX) * rise - dy * width;
    const thickness = 0.020 / Math.hypot(nx, ny, nz);
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) =>
      [x * sign + u * width + v * nx * thickness,
        y + u * rise * sign + v * ny * thickness, z + v * nz * thickness]);
  });
  const last = positions.length - 4;
  const faces: Point[] = [[0, 2, 1], [0, 3, 2], [last, last + 1, last + 2], [last, last + 2, last + 3]];
  for (let ring = 0; ring < last; ring += 4) {
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      faces.push([ring + i, ring + next, ring + next + 4], [ring + i, ring + next + 4, ring + i + 4]);
    }
  }
  smooth(mesh(spine, `strap_${side}`, { positions, faces, color: backpackColor }));

  const x = sign * 0.157;
  mesh(spine, `buckle_${side}`, {
    positions: [[x - 0.041, 0.193, 0.205], [x + 0.041, 0.193, 0.205],
      [x + 0.041, 0.251, 0.201], [x - 0.041, 0.251, 0.201]],
    faces: [[0, 1, 2], [0, 2, 3]], color: "paper_0",
  });
}

function addTorso(spine: ModelNode) {
  smooth(shape(spine, "shirt", [
    [-0.07, 0.224, 0.145, 0, 0.006], [0.009, 0.24, 0.162], [0.243, 0.203, 0.145],
    [0.365, 0.248, 0.144], [0.438, 0.134, 0.098],
  ], "paper_3", { hem: [0.004, -0.017, 0.015, 0.035, 0.017, 0.039, 0.029, 0.016] }));
  smooth(shape(spine, "backpack", [
    [-0.026, 0.139, 0.083, 0, -0.188], [0.04, 0.191, 0.128, 0, -0.209],
    [0.292, 0.181, 0.125, 0, -0.202], [0.371, 0.13, 0.088, 0, -0.174],
  ], backpackColor, { sides: 6 }));
  smooth(shape(spine, "pack_pocket", [
    [0.034, 0.131, 0.044, 0, -0.319], [0.185, 0.124, 0.036, 0, -0.326],
  ], "water_2", { sides: 6 }));

  for (const [side, sign] of [["l", -1], ["r", 1]] as const) {
    addStrap(spine, side, sign);
  }
  merge(spine, "torso", spine.children);
}

function addJacket(spine: ModelNode) {
  const shell = smooth(shape(spine, "jacket", [
    [-0.109, 0.221, 0.163], [-0.048, 0.243, 0.176], [0.225, 0.23, 0.186],
    [0.352, 0.258, 0.172], [0.418, 0.163, 0.129],
  ], "olive_1"));
  for (const face of shell.faces) {
    if (face.vertices.every((vertex) => vertex.y <= -0.048)) face.finish = { swatch: "olive_0" };
    if (face.vertices.every((vertex) => vertex.y >= 0.352)) face.finish = { swatch: "olive_2" };
  }
  shape(spine, "storm_collar", [
    [0.35, 0.151, 0.124], [0.444, 0.138, 0.126],
  ], "olive_0", { sides: 6 });
  box(spine, "storm_flap", { at: [0, -0.044, 0.175], size: [0.057, 0.4, 0.04], color: "olive_0" });
  for (const sign of [-1, 1]) {
    box(spine, sign < 0 ? "pocket_l" : "pocket_r", {
      at: [sign * 0.121, 0.02, 0.167], size: [0.115, 0.102, 0.055], color: "olive_0",
    });
  }
  merge(spine, "torso", spine.children);
}

function addArm(spine: ModelNode, side: "l" | "r", sign: number, outfit: Outfit) {
  const snow = outfit === "snow";
  const shoulder = joint(spine, `arm_upper_${side}`, { at: [sign * 0.205, 0.347, 0] });
  if (outfit === "surf") {
    // A bare upper arm, slimmer than the tee's sleeve, tapering from the shoulder.
    smooth(shape(shoulder, `arm_upper_${side}`, [
      [-0.207, 0.068, 0.07, sign * 0.04],
      [-0.1, 0.08, 0.082, sign * 0.026],
      [0.037, 0.088, 0.086, sign * 0.006],
    ], "skin_3", { sides: 6 }));
  } else smooth(shape(shoulder, `arm_upper_${side}`, [
    [-0.207, 0.105, 0.104, sign * 0.052],
    [-0.10, 0.119, 0.117, sign * 0.033],
    [0.037, 0.104, 0.102, sign * 0.006],
  ], snow ? "olive_2" : "paper_3", {
    hem: snow ? undefined : side === "l"
      ? [-0.016, 0.008, 0.03, 0.017, 0.02, 0.018, 0.013, 0.013]
      : [0.008, -0.016, 0.013, 0.013, 0.018, 0.02, 0.017, 0.03],
  }));
  const elbow = joint(shoulder, `arm_lower_${side}`, { at: [sign * 0.049, -0.178, 0.003] });
  // Only the exploring outfit wears the watch; surfing and snowboarding leave the wrist bare or gloved.
  const watch = side === "l" && outfit === "explore";
  smooth(shape(elbow, watch ? "forearm_l" : `arm_lower_${side}`, snow ? [
    [-0.223, 0.077, 0.084, sign * 0.025, 0.016],
    [-0.146, 0.092, 0.099, sign * 0.02, 0.011], [0.068, 0.106, 0.109],
  ] : [
    [-0.221, 0.058, 0.064, sign * 0.031, 0.019],
    [0.053, 0.076, 0.079],
  ], snow ? "olive_1" : "skin_3", { sides: 6 }));
  if (watch) {
    shape(elbow, "watch_band", [
      [-0.164, 0.071, 0.079, -0.025, 0.014], [-0.123, 0.074, 0.081, -0.021, 0.01],
    ], "hair_0", { sides: 6 });
    box(elbow, "watch_face", { at: [-0.077, -0.17, 0.037], size: [0.056, 0.058, 0.071], color: "metal_1" });
    merge(elbow, "arm_lower_l", elbow.children);
  }
  const wrist = joint(elbow, `hand_${side}`, { at: [sign * 0.025, -0.179, 0.016] });
  smooth(shape(wrist, `hand_${side}`, [
    [-0.12, 0.045, 0.06, sign * 0.008, 0.016], [-0.086, 0.076, 0.078, sign * 0.009, 0.02],
    [0.025, 0.062, 0.069],
  ], snow ? "outline_0" : "skin_3", { sides: 6 }));
}

function addLeg(hips: ModelNode, side: "l" | "r", sign: number, outfit: Outfit) {
  const snow = outfit === "snow";
  const thigh = joint(hips, `leg_upper_${side}`, { at: [sign * 0.121, -0.015, 0] });
  if (outfit === "surf") {
    // Loose boardshorts to just below the knee with a teal cuff at the hem. A teal panel down the whole outer
    // face read as a bare blue thigh against the sea when the surfer sits astride the board.
    const shorts = smooth(shape(thigh, `leg_upper_${side}`, [
      [-0.252, 0.122, 0.13, sign * 0.02], [-0.19, 0.128, 0.138, sign * 0.01],
      [0.043, 0.122, 0.148],
    ], boardshorts, { sides: 6 }));
    for (const face of shorts.faces) {
      if (face.vertices.every((vertex) => vertex.y < -0.18)) face.finish = { swatch: "water_2" };
    }
    addBareLeg(thigh, side, sign);
    return;
  }
  smooth(shape(thigh, snow ? `leg_upper_${side}` : `shorts_${side}`, [
    [-0.241, 0.109, 0.117, sign * 0.016], [-0.19, 0.124, 0.133, sign * 0.009],
    [0.043, 0.12, 0.146],
  ], snow ? "metal_0" : "olive_2", { sides: 6 }));
  if (!snow) {
    box(thigh, `cargo_pocket_${side}`, {
      at: [sign * 0.081, -0.172, 0.091], size: [0.11, 0.108, 0.076], color: "olive_1",
    });
    merge(thigh, `leg_upper_${side}`, thigh.children);
  }
  const knee = joint(thigh, `leg_lower_${side}`, { at: [sign * 0.01, -0.199, 0] });
  // The socks and soles already close the hidden ends of the calf and shoe.
  smooth(shape(knee, snow ? `leg_lower_${side}` : `calf_${side}`, snow ? [
    [-0.264, 0.094, 0.103], [0.077, 0.112, 0.116],
  ] : [
    [-0.298, 0.063, 0.066], [0.065, 0.079, 0.072],
  ], snow ? "metal_0" : "skin_3", { sides: 6, open: snow ? undefined : "bottom" }));
  if (!snow) {
    shape(knee, `sock_${side}`, [
      [-0.306, 0.066, 0.074], [-0.187, 0.076, 0.079, 0, -0.005],
    ], "paper_3", { sides: 6 });
    merge(knee, `leg_lower_${side}`, knee.children);
  }
  const ankle = joint(knee, `foot_${side}`, { at: [0, -0.279, 0] });
  const toe = sign * 0.018;
  if (snow) {
    const boot = smooth(shape(ankle, `foot_${side}`, [
      [-0.127, 0.108, 0.18, toe, 0.067], [-0.081, 0.116, 0.186, toe, 0.069],
      [0.042, 0.096, 0.118, 0, 0.035], [0.167, 0.079, 0.093],
    ], "metal_0"));
    paint(boot, "metal_1", ({ normal }) => normal[1] > 0.42 && normal[2] > 0.36);
    for (const face of boot.faces) {
      if (face.vertices.every((vertex) => vertex.y <= -0.081)) face.finish = { swatch: "outline_0" };
    }
    return;
  }
  shape(ankle, `sole_${side}`, [
    [-0.127, 0.108, 0.18, toe, 0.067], [-0.081, 0.116, 0.186, toe, 0.069],
  ], "paper_2");
  const shoe = smooth(shape(ankle, `sneaker_${side}`, [
    [-0.083, 0.111, 0.178, toe, 0.065], [-0.037, 0.108, 0.171, toe, 0.069],
    [0.026, 0.083, 0.114, toe, 0.035], [0.066, 0.07, 0.083],
  ], "hair_0", { open: "bottom" }));
  paint(shoe, "paper_3", ({ normal }) => normal[1] > 0.56 && normal[2] > 0.36);
  merge(ankle, `foot_${side}`, ankle.children);
}

export function build({ snow, surf }: Params = {}) {
  const outfit: Outfit = snow === 1 ? "snow" : surf === 1 ? "surf" : "explore";
  const root = model(outfit === "explore" ? "character" : `character_${outfit}`);
  const ground = joint(root, "root", { at: [0, 0, 0] });
  const hips = joint(ground, "hips", { at: [0, 0.62, 0] });
  // Hide the waist's upper rim inside the shirt so it surrounds the spine pivot.
  const waist = { explore: "olive_1", snow: "metal_0", surf: boardshorts } as const;
  smooth(shape(hips, "hips", [[-0.122, 0.222, 0.137], [0.12, 0.174, 0.115]], waist[outfit]));
  const spine = joint(hips, "spine", { at: [0, 0.073, 0] });
  if (outfit === "snow") addJacket(spine);
  else if (outfit === "surf") addBareTorso(spine);
  else addTorso(spine);
  addHead(joint(spine, "head", { at: [0, 0.414, 0.006] }), outfit === "snow");

  for (const [side, sign] of [["l", -1], ["r", 1]] as const) {
    addArm(spine, side, sign, outfit);
    addLeg(hips, side, sign, outfit);
  }
  return root;
}
