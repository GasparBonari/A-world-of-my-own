// art/models/headland_steps.ts: stone steps up the lighthouse knoll with timber handrails.
// The flight climbs along −Z from the origin at its foot. Params: width, treads, and per tread start, end, height
// and bottom (metres along and above the foot), from src/world/locations/headlandSteps.ts.
import { box, colliderBox, merge, model, paint, strut, type Params } from "../lib/mw";

export function build(params: Params) {
  const get = (name: string) => {
    const value = params[name];
    if (value === undefined) throw new Error(`Headland steps need ${name}`);
    return value;
  };
  const width = get("width");
  const treads = Array.from({ length: get("treads") }, (_, index) => ({
    start: get(`start${index}`), end: get(`end${index}`), height: get(`height${index}`), bottom: get(`bottom${index}`),
  }));
  const length = treads[treads.length - 1].end;

  const root = model("headland_steps");
  for (const [index, { start, end, height, bottom }] of treads.entries()) {
    const step = box(root, `step_${index}`, {
      size: [width, height - bottom, end - start], at: [0, bottom, -(start + end) / 2], color: index % 2 ? "stone_2" : "stone_1",
    });
    paint(step, "stone_3", ({ normal }) => normal[1] > 0.5);
  }
  merge(root, "flight", root.children.slice());

  // Posts every metre or so of climb along both sides, joined by a rail.
  const postHeight = 0.85;
  const posts: { along: number; y: number }[] = [];
  let next = 0;
  for (const { start, end, height } of treads) {
    if (start < next) continue;
    posts.push({ along: (start + end) / 2, y: height });
    next = start + 1.4;
  }
  const lastTread = treads[treads.length - 1];
  posts.push({ along: lastTread.end - 0.2, y: lastTread.height });
  for (const [sideIndex, side] of [-1, 1].entries()) {
    const x = side * (width / 2 - 0.09);
    for (const [index, { along, y }] of posts.entries()) {
      box(root, `post_${sideIndex}_${index}`, { size: [0.14, postHeight, 0.14], at: [x, y, -along], color: "wood_1" });
      const previous = posts[index - 1];
      if (previous) {
        strut(root, `rail_${sideIndex}_${index}`, {
          from: [x, previous.y + postHeight - 0.05, -previous.along], to: [x, y + postHeight - 0.05, -along],
          radius: 0.075, sides: 4, roll: 45, color: "wood_2",
        });
      }
    }
    colliderBox(root, { at: [side * (width / 2 + 0.05), 0, -length / 2], size: [0.2, length] });
  }
  merge(root, "handrails", root.children.filter(({ name }) => /^(post|rail)_/.test(name)));
  return root;
}
