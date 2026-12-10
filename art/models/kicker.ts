// art/models/kicker.ts: a packed-snow jump on the snowboard run (8.4b). Riders travel toward −Z: a curved
// in-run rises to the lip, a short flat deck follows and the back falls away. The model sits on flat ground;
// the course tilts it to the slope. Params: height (lip), length (in-run start to the foot of the back),
// width (across the deck).
import { cylinder, merge, mesh, model, type Params } from "../lib/mw";

type Point = [number, number, number];

/** The profile as [share of the in-run, share of the lip height]: a transition that steepens toward the lip. */
const inRun = [[0, 0], [0.22, 0.06], [0.44, 0.2], [0.64, 0.42], [0.82, 0.7], [1, 1]] as const;

export function build(p: Params) {
  const height = p.height ?? 1;
  const length = p.length ?? 4.8;
  const width = p.width ?? 3;
  const root = model("kicker");

  const run = length * 0.62;
  const deck = length * 0.12;
  const start = length / 2;
  // [z, y] from the in-run's foot to the back's foot. The deck rises a little so the lip reads as an edge.
  const profile: [number, number][] = [
    ...inRun.map(([along, up]): [number, number] => [start - along * run, up * height]),
    [start - run - deck, height * 1.04],
    [-start, 0],
  ];
  const lip = inRun.length - 1;

  // The walls slope outward, so the base is wider than the deck by the same batter on each side.
  const batter = 0.35;
  const half = (y: number) => width / 2 + batter * (1 - y / height);
  const positions: Point[] = [];
  const at = new Map<string, number>();
  const vertex = (point: Point) => {
    const key = point.map((value) => value.toFixed(5)).join();
    const known = at.get(key);
    if (known !== undefined) return known;
    positions.push(point);
    at.set(key, positions.length - 1);
    return positions.length - 1;
  };
  const top = (index: number, side: number) => {
    const [z, y] = profile[index];
    return vertex([side * half(y), y, z]);
  };
  const base = (index: number, side: number) => vertex([side * half(0), 0, profile[index][0]]);

  const faces: { deck: [number, number, number][]; back: [number, number, number][]; walls: [number, number, number][] } =
    { deck: [], back: [], walls: [] };
  // Feet where a wall meets the snow collapse into one vertex, so their degenerate halves drop out.
  const add = (list: [number, number, number][], a: number, b: number, c: number) => {
    if (a !== b && b !== c && a !== c) list.push([a, b, c]);
  };
  for (let index = 0; index < profile.length - 1; index++) {
    const surface = index <= lip ? faces.deck : faces.back;
    // Top: from +Z toward −Z with +X on the right, wound to face up.
    add(surface, top(index, -1), top(index, 1), top(index + 1, 1));
    add(surface, top(index, -1), top(index + 1, 1), top(index + 1, -1));
    // Walls: a strip from the base to the top edge on each side, wound to face outward.
    add(faces.walls, base(index, 1), base(index + 1, 1), top(index + 1, 1));
    add(faces.walls, base(index, 1), top(index + 1, 1), top(index, 1));
    add(faces.walls, base(index, -1), top(index + 1, -1), base(index + 1, -1));
    add(faces.walls, base(index, -1), top(index, -1), top(index + 1, -1));
  }
  const bottom: [number, number, number][] = [];
  add(bottom, base(0, -1), base(profile.length - 1, -1), base(profile.length - 1, 1));
  add(bottom, base(0, -1), base(profile.length - 1, 1), base(0, 1));

  const body = mesh(root, "body", {
    positions, faces: [...faces.deck, ...faces.back, ...faces.walls, ...bottom], color: "snow_2",
  });
  // The in-run and deck wear the groomed snow tile; the back is plain and the underside sits in shade.
  const backStart = faces.deck.length;
  const wallStart = backStart + faces.back.length;
  const bottomStart = wallStart + faces.walls.length;
  for (const [index, face] of body.faces.entries()) {
    if (index < backStart) face.finish = { tile: "snow_ground", rotate: 0 };
    else if (index >= bottomStart) face.finish = { swatch: "snow_1" };
  }

  // A dyed line across the in-run's last facet marks the lip so riders can judge it, as park crews spray it.
  const [lipZ, lipY] = profile[lip];
  const [prevZ, prevY] = profile[lip - 1];
  const lineDepth = 0.25;
  const nearY = lipY - (lipY - prevY) * lineDepth / (prevZ - lipZ);
  const lift = 0.012;
  mesh(root, "lip_line", {
    positions: [
      [-half(nearY), nearY + lift, lipZ + lineDepth], [half(nearY), nearY + lift, lipZ + lineDepth],
      [half(lipY), lipY + lift, lipZ], [-half(lipY), lipY + lift, lipZ],
    ],
    faces: [[0, 1, 2], [0, 2, 3]],
    color: "cloth_2",
  });

  // Two marker stakes beside the lip, clear of the battered walls, mustard like the course flags' tips.
  for (const side of [-1, 1]) {
    const x = side * (half(0) + 0.15);
    cylinder(root, `stake_${side < 0 ? "left" : "right"}`, {
      at: [x, 0, lipZ], radius: 0.05, height: lipY + 0.45, sides: 6, color: "mustard_2",
    });
  }

  merge(root, "snow_ramp", root.children.slice());
  return root;
}
