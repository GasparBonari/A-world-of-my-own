import {
  box, colliderBox, cutaway, cylinder, fx, group, merge, mesh, model, paint, prism, rng, spawn, tile, zone,
  type ModelNode, type Params,
} from "../lib/mw";

const floor = 0.5;
const course = 0.375;
const timber = ["log_2", "log_3", "log_2", "log_1", "log_2", "log_3", "log_2", "log_1", "log_2"] as const;
const wallTop = floor + timber.length * course;
// Wall centre lines. The room is wide enough for the explore camera's arm.
const halfWidth = 5.5;
const halfDepth = 4;
const thickness = 0.5;
const doorTopRow = 6;
const windowTopRow = 7;
const door = { left: 0.9, right: 2.4, height: doorTopRow * course };
// Courses that stay when a wall is cut away, so the room's outline still reads.
const stubRows = 1;
// Porch deck depth in front of the front wall's centre line.
const porchDepth = 1.92;
const pitch = 0.4914;
const eave = halfWidth + 0.84;
const eaveY = wallTop - 0.05;
const ridge = eaveY + pitch * eave;
const paneColors = ["emissive_2", "emissive_1", "emissive_3", "emissive_2"] as const;
type Point = readonly [number, number, number];

function log(
  parent: ModelNode, name: string, from: number, to: number, y: number, z: number,
  color: (typeof timber)[number], rotY = 0,
) {
  // Flat crowns meet the next course. The bevels leave a shadow between logs.
  const ring = [
    [0, -0.125], [0.0625, -0.25], [0.3125, -0.25], [course, -0.125],
    [course, 0.125], [0.3125, 0.25], [0.0625, 0.25], [0, 0.125],
  ];
  const positions = [0, to - from].flatMap((x) => ring.map(([height, depth]): Point => [x, height, depth]));
  const faces: Point[] = [];
  for (let i = 0; i < ring.length; i++) {
    const next = (i + 1) % ring.length;
    faces.push([i, next, next + 8], [i, next + 8, i + 8]);
  }
  for (let i = 1; i < ring.length - 1; i++) {
    faces.push([0, i + 1, i], [8, i + 8, i + 9]);
  }
  return paint(mesh(parent, name, { at: [from, y, z], rotY, color, positions, faces }),
    "wood_2", ({ normal }) => Math.abs(normal[0]) > 0.5);
}

function windowFrame(
  parent: ModelNode, id: string, x: number, y: number, width: number, height: number, depth: number,
) {
  const rail = 0.125;
  for (const side of [-1, 1]) {
    const edge = side === -1 ? "left" : "right";
    box(parent, `jamb_${id}_${edge}`, {
      at: [x + side * (width + rail) / 2, y, 0], size: [rail, height, depth], color: "wood_2",
    });
  }
  box(parent, `sill_${id}`, { at: [x, y - rail, 0], size: [width + 0.5, rail, depth + 0.16], color: "wood_3" });
  box(parent, `lintel_${id}`, { at: [x, y + height, 0], size: [width + 0.25, rail, depth], color: "wood_2" });
  box(parent, `mullion_${id}`, { at: [x, y, 0], size: [rail, height, depth - 0.06], color: "wood_1" });
  box(parent, `transom_${id}`, {
    at: [x, y + (height - rail) / 2, 0], size: [width, rail, depth - 0.09], color: "wood_1",
  });
  const paneWidth = (width - rail) / 2;
  const paneHeight = (height - rail) / 2;
  paneColors.forEach((color, index) => {
    box(parent, `pane_${id}_${index}`, {
      at: [x + (index % 2 - 0.5) * (paneWidth + rail), y + (index < 2 ? 0 : paneHeight + rail), 0],
      size: [paneWidth, paneHeight, 0.125], color,
    });
  });
  fx(parent, `window_${id}`, { at: [x, y + height / 2, depth / 2 + rail] });
}

// Windows are [centre, width] pairs in wall-local X.
function wall(
  root: ModelNode, side: string, z: number, rotY: number, halfSpan: number,
  windows: readonly (readonly [number, number])[], random: ReturnType<typeof rng>,
) {
  const groupName = `wall_${side}`;
  const placement = {
    at: [Math.sin(rotY * Math.PI / 180) * z, 0, Math.cos(rotY * Math.PI / 180) * z] as const,
    rotY,
  };
  const wall = cutaway(group(root, groupName, placement), groupName);
  const base = group(root, `wall_base_${side}`, placement);
  const isFront = side === "pz";
  const sillRow = isFront ? 2 : 3;

  for (const [row, color] of timber.entries()) {
    // Alternate long and short ends to suggest interlocking corner notches.
    const longEnds = (row % 2 === 0) === (rotY % 180 === 0);
    const reach = longEnds ? 0.49 : 0.32;
    const from = -halfSpan - reach - random.range(0, 0.06);
    const to = halfSpan + reach + random.range(0, 0.06);
    const y = floor + row * course;
    const openings: [number, number][] = [];
    if (row >= sillRow && row < windowTopRow) {
      for (const [x, width] of windows) openings.push([x - width / 2, x + width / 2]);
    }
    if (isFront && row < doorTopRow) openings.push([door.left, door.right]);
    openings.sort(([a], [b]) => a - b);
    const parent = row < stubRows ? base : wall;
    let start = from;
    openings.forEach(([left, right], index) => {
      log(parent, `log_${side}_${row}_${index}`, start, left, y, 0, color);
      start = right;
    });
    log(parent, `log_${side}_${row}_end`, start, to, y, 0, color);
  }
  merge(base, `wall_base_logs_${side}`, base.children);
  windows.forEach(([x, width], index) => {
    windowFrame(wall, `${side}_${index}`, x, floor + sillRow * course, width, (windowTopRow - sillRow) * course, 0.64);
  });
  merge(wall, `wall_joinery_${side}`, wall.children.filter((node) => node.faces.length > 0));

  // Collider ends use the same opening as the visible front wall.
  const spans = isFront ? [[-halfSpan, door.left], [door.right, halfSpan]] : [[-halfSpan, halfSpan]];
  for (const [left, right] of spans) {
    colliderBox(wall, { at: [(left + right) / 2, 0, 0], size: [right - left, thickness] });
  }
  return wall;
}

function frontDoor(wall: ModelNode) {
  const width = door.right - door.left;
  const trim = group(wall, "entry_frame");
  for (const [side, x] of [["left", door.left - 0.08], ["right", door.right + 0.08]] as const) {
    box(trim, `entry_${side}`, { at: [x, floor, 0], size: [0.16, door.height, 0.67], color: "wood_1" });
  }
  box(trim, "entry_header", {
    at: [(door.left + door.right) / 2, floor + door.height, 0], size: [width + 0.5, 0.1875, 0.72],
    color: "wood_2",
  });
  merge(trim, "entry_trim", trim.children);

  const doorWidth = width - 0.125;
  const hinge = group(wall, "open_door", { at: [door.left + 0.08, floor + 0.016, -0.18], rotY: 78 });
  const leaf = box(hinge, "door_boards", {
    at: [doorWidth / 2, 0, 0], size: [doorWidth, door.height - 0.1, 0.16], color: "wood_1",
  });
  tile(leaf, "planks", ({ normal }) => Math.abs(normal[2]) > 0.5, { rotate: 90 });
  for (const y of [0.25, 1.72]) {
    box(hinge, `door_batten_${y === 0.25 ? "lower" : "upper"}`, {
      at: [doorWidth / 2, y, 0.12], size: [doorWidth - 0.16, 0.16, 0.14], color: "wood_2",
    });
  }
  box(hinge, "door_latch", { at: [doorWidth - 0.19, 0.97, 0.13], size: [0.16, 0.25, 0.16], color: "metal_1" });
  merge(hinge, "door_leaf", hinge.children);
  colliderBox(hinge, { at: [doorWidth / 2, 0, 0], size: [doorWidth, 0.24] });
}

function slope(
  parent: ModelNode, name: string, left: number, right: number, heightLeft: number, heightRight: number,
  span: number, depth: number, z: number, color: "roof_1" | "wood_2",
) {
  const back = z - span / 2;
  const front = z + span / 2;
  return mesh(parent, name, {
    color,
    positions: [
      [left, heightLeft, front], [right, heightRight, front], [right, heightRight - depth, front], [left, heightLeft - depth, front],
      [left, heightLeft, back], [right, heightRight, back], [right, heightRight - depth, back], [left, heightLeft - depth, back],
    ],
    faces: [
      [0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4],
      [3, 7, 6], [3, 6, 2], [0, 4, 7], [0, 7, 3], [1, 2, 6], [1, 6, 5],
    ],
  });
}

function mainRoof(root: ModelNode) {
  const roof = cutaway(group(root, "roof"), "roof");
  const span = 2 * halfDepth + 1.64;
  for (const [side, left, right, yLeft, yRight] of [
    ["left", -eave, 0, eaveY, ridge], ["right", 0, eave, ridge, eaveY],
  ] as const) {
    const panel = slope(roof, `roof_${side}`, left, right, yLeft, yRight, span, 0.24, 0, "roof_1");
    tile(panel, "shingles", ({ normal }) => normal[1] > 0.5, { rotate: 90 });
    paint(panel, "wood_1", ({ normal }) => normal[1] < -0.5);
    for (const [end, z] of [["front", span / 2], ["back", -span / 2]] as const) {
      const fascia = slope(
        roof, `rake_${side}_${end}`, side === "left" ? left - 0.025 : left,
        side === "right" ? right + 0.025 : right, yLeft - 0.06, yRight - 0.06, 0.22, 0.29, z, "wood_2",
      );
      paint(fascia, "wood_3", ({ normal }) => normal[1] > 0.5);
    }
  }
  box(roof, "ridge_cap", { at: [0, ridge - 0.13, 0], size: [0.33, 0.28, span + 0.35], color: "roof_3" });

  for (const [end, z, rotY] of [["front", halfDepth, 0], ["back", -halfDepth, 180]] as const) {
    box(roof, `gable_sill_${end}`, { at: [0, wallTop - 0.04, z], size: [2 * halfWidth, 0.23, 0.48], color: "log_1" });
    const gable = prism(roof, `gable_${end}`, {
      at: [0, wallTop + 0.19, z], size: [0.46, pitch * halfWidth, 2 * halfWidth], rotY: 90, color: "log_2",
    });
    tile(gable, "planks", ({ normal }) => Math.abs(normal[0]) > 0.5, { rotate: 90 });
    const trim = group(roof, `gable_trim_${end}`, { at: [0, 0, z + Math.sign(z) * 0.28], rotY });
    windowFrame(trim, `gable_${end}`, 0, wallTop + 0.16, 1.18, 1.12, 0.22);
    merge(trim, `gable_window_${end}`, trim.children.filter((node) => node.faces.length > 0));
  }
  for (const [side, x] of [["left", -halfWidth], ["right", halfWidth]] as const) {
    box(roof, `eave_beam_${side}`, { at: [x, wallTop - 0.04, 0], size: [0.49, 0.26, 2 * halfDepth + 0.47], color: "wood_2" });
  }

  // Above the wood stove in the back right corner.
  const [chimneyX, chimneyZ] = [4.6, -3.1];
  const stack = 2.1;
  const chimney = group(roof, "chimney", { at: [chimneyX, eaveY + pitch * (eave - chimneyX) - 0.38, chimneyZ] });
  tile(box(chimney, "chimney_stack", { size: [0.88, stack, 0.9], color: "stone_2" }),
    "cobbles", ({ normal }) => Math.abs(normal[1]) < 0.5);
  const crown = box(chimney, "chimney_crown", { at: [0, stack, 0], size: [1.05, 0.19, 1.07], color: "stone_3" });
  paint(crown, "stone_0", ({ normal }) => normal[1] > 0.5);
  for (const [side, offset] of [["near", -0.37], ["far", 0.37]] as const) {
    box(chimney, `flue_x_${side}`, { at: [offset, stack + 0.19, 0], size: [0.17, 0.19, 0.9], color: "stone_2" });
    box(chimney, `flue_z_${side}`, { at: [0, stack + 0.19, offset], size: [0.57, 0.19, 0.17], color: "stone_2" });
  }
  merge(chimney, "masonry", chimney.children);
  fx(chimney, "chimney", { at: [0, stack + 0.38, 0] });
  return roof;
}

function porch(root: ModelNode, roof: ModelNode) {
  const porch = group(root, "porch");
  // The covered porch runs from the left corner to just short of the door.
  const posts = [-halfWidth - 0.1, 0.03] as const;
  const canopyLeft = posts[0] - 0.4;
  const canopyRight = posts[1] + 0.33;
  const canopyX = (canopyLeft + canopyRight) / 2;
  const canopyWidth = canopyRight - canopyLeft;
  const canopy = group(roof, "porch_canopy", { at: [canopyX, 0, halfDepth - 0.34], rotY: 90 });
  const panel = slope(canopy, "porch_shingles", -1.81, 0, 3.22, 3.49, canopyWidth, 0.21, 0, "roof_1");
  tile(panel, "shingles", ({ normal }) => normal[1] > 0.5);
  tile(panel, "planks", ({ normal }) => normal[1] < -0.5);
  box(roof, "porch_fascia", {
    at: [canopyX, 3.02, halfDepth + 1.46], size: [canopyWidth + 0.02, 0.22, 0.2], color: "wood_3",
  });
  const postZ = halfDepth + 1.21;
  for (const [side, x] of [["left", posts[0]], ["right", posts[1]]] as const) {
    box(porch, `post_${side}`, { at: [x, 0, postZ], size: [0.26, 3.13, 0.26], color: "wood_2" });
    box(porch, `post_foot_${side}`, { at: [x, 0, postZ], size: [0.38, 0.26, 0.38], color: "stone_1" });
    box(porch, `post_bracket_${side}`, { at: [x, 2.8, postZ], size: [0.38, 0.25, 0.36], color: "wood_1" });
    colliderBox(porch, { at: [x, 0, postZ], size: [0.3, 0.3] });
  }
  box(roof, "porch_beam", {
    at: [(posts[0] + posts[1]) / 2, 2.97, postZ], size: [posts[1] - posts[0] + 0.4, 0.24, 0.27], color: "wood_1",
  });
  for (const [index, front] of [porchDepth + 0.93, porchDepth + 0.48].entries()) {
    const back = porchDepth - 0.02;
    const tread = box(porch, `step_${index}`, {
      at: [1.65, index / 6, halfDepth + (front + back) / 2], size: [2.05, 1 / 6, front - back], color: "wood_2",
    });
    tile(tread, "planks", ({ normal }) => normal[1] > 0.5);
  }

  const benchZ = halfDepth + 0.71;
  box(porch, "bench_seat", { at: [-1.78, 0.94, benchZ], size: [1.65, 0.16, 0.55], color: "wood_3" });
  box(porch, "bench_back", { at: [-1.78, 1.13, benchZ - 0.21], size: [1.65, 0.32, 0.125], color: "wood_2" });
  for (const [side, x] of [["left", -2.45], ["right", -1.11]] as const) {
    box(porch, `bench_support_${side}`, { at: [x, floor, benchZ - 0.08], size: [0.17, 0.92, 0.45], color: "wood_1" });
  }
  colliderBox(porch, { at: [-1.78, 0, benchZ], size: [1.65, 0.55] });

  const lantern = [0.19, 2.1, halfDepth + 0.38] as const;
  box(porch, "lantern_glass", { at: lantern, size: [0.25, 0.34, 0.25], color: "emissive_2" });
  box(porch, "lantern_base", { at: [lantern[0], 1.99, lantern[2]], size: [0.33, 0.14, 0.33], color: "metal_1" });
  box(porch, "lantern_cap", { at: [lantern[0], 2.4, lantern[2]], size: [0.34, 0.16, 0.34], color: "metal_1" });
  box(porch, "lantern_mount", { at: [lantern[0], 2.53, lantern[2] - 0.14], size: [0.15, 0.15, 0.45], color: "metal_1" });
  fx(porch, "porch_lantern", { at: [lantern[0], 2.28, lantern[2] + 0.18] });
  merge(porch, "porch_joinery", porch.children.filter((node) => node.faces.length > 0));
}

function exteriorDetails(root: ModelNode) {
  const details = group(root, "exterior_details");
  for (const [id, x, height, accent] of [["tall", 3.1, 2.12, "water_2"], ["short", 3.73, 1.83, "mustard_2"]] as const) {
    const widths = [0.13, 0.26, 0.31, 0.28, 0.08];
    const levels = [0, 0.18, 0.47, 0.73, 1];
    const positions = levels.flatMap((level, index): Point[] => {
      const w = widths[index];
      return [[-w, level * height, 0.29 - level * 0.34], [w, level * height, 0.29 - level * 0.34]];
    });
    const back = positions.map(([x, y, z]): Point => [x, y, z - 0.125]);
    const ends: Point[] = [[1, 0, 10], [1, 10, 11], [8, 9, 19], [8, 19, 18]];
    const strips: Point[][] = [];
    for (let i = 0; i < 8; i += 2) {
      strips.push([
        [i, i + 1, i + 3], [i, i + 3, i + 2], [i + 10, i + 13, i + 11], [i + 10, i + 12, i + 13],
        [i, i + 2, i + 12], [i, i + 12, i + 10], [i + 1, i + 11, i + 13], [i + 1, i + 13, i + 3],
      ]);
    }
    const board = mesh(details, `surfboard_${id}`, {
      at: [x, floor + 0.015, halfDepth + 0.58], positions: positions.concat(back),
      faces: [...strips[2], ...ends, ...strips[0], ...strips[1], ...strips[3]], color: "paper_3",
    });
    for (const face of board.faces.slice(0, strips[2].length)) face.finish = { swatch: accent };
    colliderBox(details, { at: [x, 0, halfDepth + 0.82], size: [0.62, 0.48] });
  }
  const rack = group(details, "wood_rack", { at: [-halfWidth + 0.57, 0, -2.4], rotY: 90 });
  box(rack, "rack_base", { at: [0, 0, -1.18], size: [1.47, 0.18, 0.74], color: "wood_1" });
  for (const [row, count] of [3, 2, 1].entries()) {
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * 0.41;
      const wood = cylinder(rack, `firewood_${row}_${i}`, {
        radius: 0.21, height: 0.67, sides: 8, color: "log_2",
      });
      for (const face of wood.faces) {
        for (const vertex of face.vertices) vertex.set(vertex.x + x, -vertex.z + 0.36 + row * 0.34, vertex.y - 1.51);
      }
      paint(wood, "wood_3", ({ normal }) => Math.abs(normal[2]) > 0.5);
    }
  }
  merge(rack, "stacked_firewood", rack.children);
  colliderBox(rack, { at: [0, 0, -1.18], size: [1.47, 0.74] });
  const crate = [halfWidth + 0.8, 0.9] as const;
  tile(box(details, "supply_crate", { at: [crate[0], 0, crate[1]], size: [0.78, 0.72, 0.77], color: "wood_2" }), "planks");
  box(details, "crate_rim", { at: [crate[0], 0.59, crate[1]], size: [0.86, 0.15, 0.85], color: "wood_1" });
  colliderBox(details, { at: [crate[0], 0, crate[1]], size: [0.86, 0.85] });
  merge(details, "exterior_props", details.children.filter((node) => node.faces.length > 0));
}

export function build(p: Params) {
  const root = model("cabin");
  const random = rng(p.seed ?? 1);
  const foundation = box(root, "stone_footing", {
    at: [0, 0, 0], size: [2 * halfWidth + 0.35, 0.28, 2 * halfDepth + 0.34], color: "stone_2",
  });
  tile(foundation, "cobbles", ({ normal }) => Math.abs(normal[1]) < 0.5);
  const deckBack = -halfDepth - 0.22;
  const deckFront = halfDepth + porchDepth;
  // Porch boards run along the front wall, so the plank direction changes at the threshold.
  const decks = ([["plank_floor", deckBack, halfDepth, 90], ["porch_deck", halfDepth, deckFront, 0]] as const)
    .map(([name, back, front, rotate]) => {
      const deck = box(root, name, {
        at: [0, 0.28, (back + front) / 2], size: [2 * halfWidth + 0.54, floor - 0.28, front - back], color: "wood_2",
      });
      return tile(deck, "planks", ({ normal }) => normal[1] > 0.5, { rotate });
    });
  merge(root, "foundation_and_deck", [foundation, ...decks]);

  // Wall-local X runs along +X on pz, -Z on px, -X on nz and +Z on nx.
  frontDoor(wall(root, "pz", halfDepth, 0, halfWidth, [[-4.25, 1.3], [-1.78, 1.7]], random));
  wall(root, "px", halfWidth, 90, halfDepth, [[-1.8, 1.5], [1, 1.6]], random);
  wall(root, "nz", halfDepth, 180, halfWidth, [[2.3, 1.8]], random);
  wall(root, "nx", halfWidth, -90, halfDepth, [[0.72, 1.18]], random);
  const roof = mainRoof(root);
  porch(root, roof);
  merge(roof, "roof_panels", roof.children.filter((node) => node.faces.length > 0));
  exteriorDetails(root);

  const inside = [halfWidth * 2 - thickness, wallTop - floor, halfDepth * 2 - thickness] as const;
  zone(root, "interior", { at: [0, floor + inside[1] / 2, 0], size: inside });
  spawn(root, "door_outside", { at: [1.82, floor, halfDepth + 0.7], facingDeg: 180 });
  spawn(root, "door_inside", { at: [1.82, floor, halfDepth - 1.15], facingDeg: 0 });
  return root;
}
