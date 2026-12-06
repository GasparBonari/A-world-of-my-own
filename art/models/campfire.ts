// art/models/campfire.ts: stone-ringed campfire with a log teepee, embers and spare firewood.
import { colliderCircle, cylinder, fx, interact, merge, model, paint, rng, smooth, sphere, strut, type Params } from "../lib/mw";

export function build(p: Params) {
  const r = rng(p.seed ?? 7);
  const root = model("campfire");

  const stones = 10;
  for (let index = 0; index < stones; index++) {
    const angle = (index / stones) * Math.PI * 2 + r.range(-0.08, 0.08);
    const radius = r.range(0.2, 0.25);
    const stone = sphere(root, `stone_${index}`, {
      radius, squash: r.range(0.62, 0.78), color: index % 3 === 0 ? "stone_2" : "rock_2",
      at: [Math.cos(angle) * 0.8, 0, Math.sin(angle) * 0.8],
    });
    paint(stone, index % 3 === 0 ? "stone_1" : "rock_1", ({ normal }) => normal[1] < -0.2);
    smooth(stone);
  }
  merge(root, "stone_ring", root.children.slice());

  cylinder(root, "ash", { radius: 0.62, height: 0.05, sides: 10, color: "stone_1" });
  // Unlit embers glow through the bloom pass; the flames themselves are sprites.
  cylinder(root, "embers", { radius: 0.4, height: 0.09, sides: 8, color: "emissive_0" });

  const logs = 5;
  for (let index = 0; index < logs; index++) {
    const angle = (index / logs) * Math.PI * 2 + 0.3;
    const foot: [number, number, number] = [Math.cos(angle) * 0.46, 0.07, Math.sin(angle) * 0.46];
    const log = strut(root, `teepee_${index}`, {
      from: foot, to: [Math.cos(angle) * 0.06, 0.66, Math.sin(angle) * 0.06], radius: 0.075, sides: 6,
      color: index % 2 ? "log_1" : "log_2",
    });
    // Charred patches.
    paint(log, "log_0", () => r.next() < 0.35);
  }
  for (const [index, angle] of [0.9, 2.5].entries()) {
    const dx = Math.cos(angle) * 0.42;
    const dz = Math.sin(angle) * 0.42;
    strut(root, `cross_log_${index}`, {
      from: [-dx, 0.12, -dz], to: [dx, 0.12, dz], radius: 0.08, sides: 6, color: "log_0",
    });
  }

  // Spare firewood stacked outside the ring.
  for (const [index, [y, z]] of [[0.095, -0.13], [0.095, 0.13], [0.24, 0]].entries()) {
    const wood = strut(root, `firewood_${index}`, {
      from: [1.05, y, z - 0.55], to: [1.75, y, z - 0.3], radius: 0.085, sides: 6, roll: 30,
      color: index === 2 ? "log_2" : "log_1",
    });
    paint(wood, "wood_3", ({ normal }) => Math.abs(normal[0]) > 0.8);
  }
  merge(root, "fire_wood", root.children.filter(({ name }) => /^(teepee|cross_log|firewood)_/.test(name)));

  fx(root, "campfire", { at: [0, 0.12, 0] });
  colliderCircle(root, { at: [0, 0, 0], radius: 1.05 });
  colliderCircle(root, { at: [1.4, 0, -0.42], radius: 0.45 });
  interact(root, "campfire", { at: [0, 0.6, 1.3], radius: 1.5 });
  return root;
}
