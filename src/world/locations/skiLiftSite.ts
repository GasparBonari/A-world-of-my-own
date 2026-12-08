import { Box3, Quaternion, Vector3, type Group } from "three";
import { readModelColliders } from "../assets/modelColliders";
import type { Collider } from "../collision/colliders";
import type { CameraBounds } from "../engine/exploreCamera";
import type { HeightField } from "../terrain/heightField";
import { skiLift, skiLiftLayout, type LiftPlacement } from "./skiLift";

export const skiLiftModels = [
  "ski_lift_station", "ski_lift_station_top", ...skiLift.pylonsAt.map((_, index) => `ski_lift_pylon_${index}`),
  "ski_lift_chair", "ski_lift_cable",
];

const forward = new Vector3(0, 0, -1);
// The cable piece's square section sits on its local y = 0; centre it on the line.
const ropeHalf = 0.07;

/** Places the lift: stations, pylons, chairs and the cable pieces along each sagging line. Static until Phase 10. */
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
  const chairs = layout.chairs.map((chair) => place("ski_lift_chair", chair));

  const direction = new Vector3();
  const cable = layout.cables.flatMap((points) => points.slice(1).map((to, index) => {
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
  }));

  const solid = [...stations, ...pylons];
  return {
    models: [...solid, ...chairs, ...cable],
    colliders: solid.flatMap((model) => readModelColliders(model)),
    cameraBounds: stations.map((model): CameraBounds => {
      const { min, max } = new Box3().setFromObject(model);
      return { min, max, padding: 0.3 };
    }),
    scatterFootprints: [layout.corridor] satisfies Collider[],
    /** The top station's deck: snow flurries fall around it. */
    topStation: stations[layout.stations.findIndex(({ kind }) => kind === "top")].position.clone(),
  };
}
