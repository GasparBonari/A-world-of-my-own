// art/models/trail_fence.ts: a trail's rope fences along its drops, the posts following the ground.
// Params: runs; per run, posts{run}; and per post x, y and z{run}_{post}: its ground relative to the origin, which
// sits at the lowest post's sunk foot (fenceFrame in src/world/locations/trailFences.ts).
import { group, model, type Params } from "../lib/mw";
import { ropeFence } from "./rope_fence";

export function build(params: Params) {
  const get = (name: string) => {
    const value = params[name];
    if (value === undefined) throw new Error(`Trail fences need ${name}`);
    return value;
  };
  const root = model("trail_fence");
  for (let run = 0; run < get("runs"); run++) {
    ropeFence(group(root, `run_${run}`), Array.from({ length: get(`posts${run}`) }, (_, index) => ({
      at: [get(`x${run}_${index}`), get(`y${run}_${index}`), get(`z${run}_${index}`)] as const,
      // Includes the 0.15 m the post sinks below its ground.
      height: 1.15 + 0.04 * ((index * 5) % 3),
      rotY: ((index * 37) % 17) - 8,
    })));
  }
  return root;
}
