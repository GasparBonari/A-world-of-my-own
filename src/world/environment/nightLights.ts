/** A light source found from emissive geometry: its centre and how far its glow reaches (10.3). */
export type LampSource = { x: number; y: number; z: number; reach: number };

/** The post pass's lamp slots: the first `pointLights` light every face, the rest only pool on the ground. */
export const lampSlots = 16;
export const pointLights = 4;

// Emissive faces within this distance of a source's first point belong to that source: one window, one fire.
const clusterRadius = 1.2;
// Reach grows with the glowing area, from a lantern's to the lighthouse lamp's (tune).
const minReach = 2.5;
const maxReach = 7;

type Attribute = { count: number; getX(index: number): number; getY(index: number): number; getZ(index: number): number };

/** World positions (x, y, z triples) of the vertices painted in the atlas's emissive row, from world-space geometry. */
export function emissivePositions(parts: readonly { position: Attribute; cell: Attribute }[], emissiveRow: number) {
  const points: number[] = [];
  for (const { position, cell } of parts) {
    for (let index = 0; index < position.count; index++) {
      if (Math.round(cell.getY(index)) === emissiveRow) {
        points.push(position.getX(index), position.getY(index), position.getZ(index));
      }
    }
  }
  return points;
}

/**
 * Groups emissive vertex positions (x, y, z triples) into light sources. Each point joins the first source whose
 * seed lies within the cluster radius, so the result is the same for the same geometry.
 */
export function clusterLamps(points: ArrayLike<number>): LampSource[] {
  const clusters: { seed: [number, number, number]; sum: [number, number, number]; count: number; extent: number }[] = [];
  for (let index = 0; index + 2 < points.length; index += 3) {
    const x = points[index];
    const y = points[index + 1];
    const z = points[index + 2];
    let cluster = clusters.find(({ seed }) => Math.hypot(x - seed[0], y - seed[1], z - seed[2]) <= clusterRadius);
    if (!cluster) clusters.push(cluster = { seed: [x, y, z], sum: [0, 0, 0], count: 0, extent: 0 });
    cluster.sum[0] += x;
    cluster.sum[1] += y;
    cluster.sum[2] += z;
    cluster.count++;
    cluster.extent = Math.max(cluster.extent, Math.hypot(x - cluster.seed[0], y - cluster.seed[1], z - cluster.seed[2]));
  }
  return clusters.map(({ sum, count, extent }) => ({
    x: sum[0] / count,
    y: sum[1] / count,
    z: sum[2] / count,
    reach: Math.min(maxReach, minReach + extent * 2.5),
  }));
}

/** Up to `lampSlots` sources nearest the focus, nearest first, so the first `pointLights` are the point lights. */
export function nearestLamps(sources: readonly LampSource[], x: number, y: number, z: number) {
  return sources
    .map((source) => ({ source, distance: Math.hypot(source.x - x, source.y - y, source.z - z) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, lampSlots)
    .map(({ source }) => source);
}

let registered: readonly LampSource[] = [];
let registeredFocus: { x: number; y: number; z: number } | null = null;

/** The island registers its sources and the camera rig's focus; the post pass reads them each frame. */
export function registerLamps(sources: readonly LampSource[], focus: { x: number; y: number; z: number }) {
  registered = sources;
  registeredFocus = focus;
  return () => {
    if (registered === sources) {
      registered = [];
      registeredFocus = null;
    }
  };
}

export const registeredLamps = () => ({ sources: registered, focus: registeredFocus });
