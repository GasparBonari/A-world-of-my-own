import { Box3, DynamicDrawUsage, Quaternion, Vector3, type BufferAttribute, type BufferGeometry, type Group } from "three";
import { readModelColliders } from "../assets/modelColliders";
import type { Collider } from "../collision/colliders";
import type { CameraBounds } from "../engine/exploreCamera";
import type { HeightField } from "../terrain/heightField";
import { advanceAmbience } from "../environment/ambientMotion";
import { skiLift, skiLiftLayout, type LiftPlacement } from "./skiLift";

export const skiLiftModels = [
  "ski_lift_station", "ski_lift_station_top", ...skiLift.pylonsAt.map((_, index) => `ski_lift_pylon_${index}`),
  "ski_lift_chair", "ski_lift_cable",
];

const forward = new Vector3(0, 0, -1);
// The cable piece's square section sits on its local y = 0; centre it on the line.
const ropeHalf = 0.07;

export function prepareSkiLift(scenes: ReadonlyMap<string, Group>, field: HeightField) {
  const layout = skiLiftLayout((x, z) => field.surfaceHeightAt(x, z));
  // IslandScene loads every name in `skiLiftModels`.
  const scene = (name: string) => scenes.get(name)!;
  const place = (name: string, { x, y, z, yaw }: LiftPlacement) => {
    const instance = scene(name).clone();
    instance.position.set(x, y, z);
    instance.rotation.y = yaw;
    instance.updateMatrixWorld(true);
    return instance;
  };

  // Sink the decks slightly so they meet the faceted ground on every side.
  const stations = layout.stations.map((station) =>
    place(station.kind === "top" ? "ski_lift_station_top" : "ski_lift_station", { ...station, y: station.y - 0.04 }));
  const pylons = layout.pylons.map((pylon, index) => place(`ski_lift_pylon_${index}`, pylon));
  const chair = scene("ski_lift_chair");
  chair.updateMatrixWorld(true);

  const direction = new Vector3();
  const { points } = layout.loop;
  const cable = points.slice(1).map((to, index) => {
    const from = points[index];
    direction.set(to.x - from.x, to.y - from.y, to.z - from.z);
    const length = direction.length();
    const piece = scene("ski_lift_cable").clone();
    piece.position.set(from.x, from.y - ropeHalf, from.z);
    piece.quaternion.copy(new Quaternion().setFromUnitVectors(forward, direction.normalize()));
    // A little overlap closes the joints where the line bends.
    piece.scale.set(1, 1, length + 0.04);
    piece.updateMatrixWorld(true);
    return piece;
  });

  const solid = [...stations, ...pylons];
  return {
    models: [...solid, ...cable],
    chairs: Array<Group>(skiLift.chairCount).fill(chair),
    loop: layout.loop,
    colliders: solid.flatMap((model) => readModelColliders(model)),
    cameraBounds: stations.map((model): CameraBounds => {
      const { min, max } = new Box3().setFromObject(model);
      return { min, max, padding: 0.3 };
    }),
    scatterFootprints: [layout.corridor] satisfies Collider[],
  };
}

/** Updates only the repeated chair vertices at the end of the outdoor batch, including in its shadow pass. */
export function animateLiftChairs(geometry: BufferGeometry, start: number, loop: ReturnType<typeof skiLiftLayout>["loop"]) {
  const { chairCount, speed } = skiLift;
  const position = geometry.getAttribute("position") as BufferAttribute;
  const normal = geometry.getAttribute("normal") as BufferAttribute;
  const size = (position.array.length - start) / chairCount;
  const attributes = [position, normal];
  const [p, n] = attributes.map((attribute) => {
    attribute.setUsage(DynamicDrawUsage);
    return attribute.array.slice(start, start + size);
  });
  const spacing = loop.length / chairCount;
  let time = 0;
  function update() {
    for (let chair = 0; chair < chairCount; chair++) {
      const { x, y, z, yaw } = loop.chairAt(time * speed + (chair + 0.25) * spacing);
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      const offset = (start + chair * size) / 3;
      for (let index = 0; index < size; index += 3) {
        position.setXYZ(offset + index / 3, x + p[index] * cos + p[index + 2] * sin, y + p[index + 1],
          z - p[index] * sin + p[index + 2] * cos);
        normal.setXYZ(offset + index / 3, n[index] * cos + n[index + 2] * sin, n[index + 1],
          -n[index] * sin + n[index + 2] * cos);
      }
    }
    for (const attribute of attributes) {
      // A pending pickup range may still need uploading if the batch was offscreen.
      if (!attribute.updateRanges.some((range) => range.start === start)) attribute.addUpdateRange(start, size * chairCount);
      attribute.needsUpdate = true;
    }
  }
  update();
  return (delta: number, reduced: boolean) => {
    const next = advanceAmbience(time, delta, reduced);
    if (next === time) return;
    time = next;
    update();
  };
}
