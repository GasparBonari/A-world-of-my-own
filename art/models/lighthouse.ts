// art/models/lighthouse.ts: red and white banded lighthouse with a gallery and a glowing lamp room.
// The door faces +Z. The beam itself is an Ambience sprite turning around fx_lamp.
import { box, colliderCircle, cone, cylinder, fx, interact, merge, model, paint, sphere, strut, tile } from "../lib/mw";

const sides = 12;
const plinthTop = 0.4;
const towerTop = 8;
const baseRadius = 1.7;
const topRadius = 1.25;
const bands = ["paper_3", "roof_2", "paper_3", "roof_2", "paper_3"] as const;

const radiusAt = (y: number) => baseRadius + (topRadius - baseRadius) * (y - plinthTop) / (towerTop - plinthTop);
const toward = (degrees: number, radius: number, y: number) => {
  const angle = degrees * Math.PI / 180;
  return [Math.sin(angle) * radius, y, Math.cos(angle) * radius] as const;
};

export function build() {
  const root = model("lighthouse");

  const plinth = cylinder(root, "plinth", { radius: 2.05, height: plinthTop, sides, color: "stone_2" });
  tile(plinth, "cobbles", ({ normal }) => Math.abs(normal[1]) < 0.5);
  paint(plinth, "stone_3", ({ normal }) => normal[1] > 0.5);

  const bandHeight = (towerTop - plinthTop) / bands.length;
  for (const [index, color] of bands.entries()) {
    const y = plinthTop + index * bandHeight;
    cylinder(root, `band_${index}`, {
      at: [0, y, 0], radius: radiusAt(y), radiusTop: radiusAt(y + bandHeight), height: bandHeight, sides, color,
    });
  }

  // Door with a stone surround and step, facing the path.
  const doorFace = radiusAt(plinthTop) - 0.06;
  box(root, "door_surround", { at: [0, plinthTop, doorFace], size: [1.12, 1.95, 0.18], color: "stone_3" });
  const door = box(root, "door", { at: [0, plinthTop, doorFace + 0.06], size: [0.84, 1.72, 0.14], color: "wood_1" });
  tile(door, "planks", ({ normal }) => Math.abs(normal[2]) > 0.5, { rotate: 90 });
  box(root, "door_step", { at: [0, 0, 2.05], size: [1.2, 0.26, 0.5], color: "stone_2" });

  // Small windows up the stair, turning round the tower.
  for (const [index, [degrees, y]] of ([[0, 3.6], [120, 4.9], [240, 2.3], [180, 6.2], [60, 6.4]] as const).entries()) {
    const radius = radiusAt(y + 0.3) - 0.04;
    box(root, `window_${index}`, { at: toward(degrees, radius, y), rotY: degrees, size: [0.48, 0.66, 0.16], color: "paper_2" });
    box(root, `window_${index}_glass`, {
      at: toward(degrees, radius + 0.04, y + 0.08), rotY: degrees, size: [0.32, 0.5, 0.14], color: "metal_0",
    });
  }
  merge(root, "tower", root.children.slice());

  // Gallery: corbelled deck and a railing.
  const deckY = towerTop + 0.24;
  cylinder(root, "corbel", { at: [0, towerTop - 0.3, 0], radius: topRadius, radiusTop: 1.95, height: 0.3, sides, color: "roof_1" });
  const deck = cylinder(root, "deck", { at: [0, towerTop, 0], radius: 1.95, height: 0.24, sides, color: "roof_1" });
  paint(deck, "stone_1", ({ normal }) => normal[1] > 0.5);
  const railRadius = 1.84;
  const railHeights = [0.36, 0.7];
  for (let index = 0; index < sides; index++) {
    const degrees = (index + 0.5) * 360 / sides;
    box(root, `rail_post_${index}`, { at: toward(degrees, railRadius, deckY), size: [0.08, 0.74, 0.08], rotY: degrees, color: "metal_0" });
    const next = (index + 1.5) * 360 / sides;
    for (const [level, height] of railHeights.entries()) {
      strut(root, `rail_${level}_${index}`, {
        from: toward(degrees, railRadius, deckY + height), to: toward(next, railRadius, deckY + height),
        radius: 0.035, sides: 4, color: "metal_0",
      });
    }
  }
  merge(root, "gallery", root.children.filter(({ name }) => /^(corbel|deck|rail)/.test(name)));

  // Lamp room: glazing that glows through the bloom pass, mullions, and a red cap.
  const glassY = deckY + 0.34;
  const glassHeight = 1.04;
  cylinder(root, "lamp_base", { at: [0, deckY, 0], radius: 1.08, height: 0.34, sides: 8, color: "roof_2" });
  cylinder(root, "lamp_glass", { at: [0, glassY, 0], radius: 0.96, height: glassHeight, sides: 8, color: "emissive_2" });
  for (let index = 0; index < 8; index++) {
    const degrees = index * 45 + 22.5;
    box(root, `mullion_${index}`, {
      at: toward(degrees, 0.92, glassY), size: [0.08, glassHeight, 0.08], rotY: degrees, color: "metal_0",
    });
  }
  const capY = glassY + glassHeight;
  cylinder(root, "cap_lip", { at: [0, capY, 0], radius: 1.22, height: 0.14, sides: 8, color: "roof_1" });
  cone(root, "cap", { at: [0, capY + 0.14, 0], radius: 1.14, height: 0.82, sides: 8, color: "roof_2" });
  sphere(root, "vent", { at: [0, capY + 0.86, 0], radius: 0.16, color: "metal_1" });
  cylinder(root, "finial", { at: [0, capY + 1.12, 0], radius: 0.035, height: 0.42, sides: 4, color: "metal_0" });
  merge(root, "lantern", root.children.filter(({ name }) => /^(lamp|mullion|cap|vent|finial)/.test(name)));

  fx(root, "lamp", { at: [0, glassY + glassHeight / 2, 0] });
  colliderCircle(root, { at: [0, 0, 0], radius: 2.1 });
  // "Signal the ships" (10.8): at the door, where the keeper would climb to the lamp.
  interact(root, "lighthouse", { at: [0, 1, 2.5], radius: 1.6 });
  return root;
}
