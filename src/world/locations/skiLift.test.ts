import { Box3, Matrix4, Triangle } from "three";
import { describe, expect, it } from "vitest";
import { localMatrix, type ModelNode } from "../../../art/lib/mw/nodes";
import { build as buildChair } from "../../../art/models/ski_lift_chair";
import { build as buildPylon } from "../../../art/models/ski_lift_pylon";
import { build as buildStation } from "../../../art/models/ski_lift_station";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { sagHeight, skiLift, skiLiftLayout } from "./skiLift";

const field = bakeHeightField(islandDef);
const surface = (x: number, z: number) => field.surfaceHeightAt(x, z);
const layout = skiLiftLayout(surface);

function modelFaces(part: ModelNode) {
  const matrix = localMatrix(part);
  return part.faces.map(({ vertices }) => vertices.map((vertex) => vertex.clone().applyMatrix4(matrix)));
}

describe("ski lift layout", () => {
  it("runs from the lift trail's end to a station below the summit", () => {
    const [base, top] = layout.stations;
    const trailEnd = islandDef.paths.find(({ id }) => id === "lift")!.points.at(-1)!;
    expect(Math.hypot(base.x - trailEnd[0], base.z - trailEnd[1])).toBeCloseTo(skiLift.baseSetback, 6);
    expect(top.y).toBeGreaterThan(base.y + 15);
    expect(top.y).toBeLessThan(islandDef.peak.height - 8);
    // Both stations stand on level flats and face each other along the line.
    for (const { x, z } of layout.stations) expect(field.slopeAt(x, z)).toBe(0);
    expect(Math.abs(top.yaw - base.yaw)).toBeCloseTo(Math.PI, 10);
  });

  it("stands each pylon on its lowest ground and carries the cable at its height", () => {
    expect(layout.pylons.length).toBe(skiLift.pylonsAt.length);
    for (const [index, { x, y, z, height }] of layout.pylons.entries()) {
      expect(y).toBeLessThan(surface(x, z));
      expect(height).toBeGreaterThanOrEqual(skiLift.minPylon);
      expect(height * 2).toBe(Math.round(height * 2));
      // Each line meets its supports every `segments` cable points.
      for (const cable of layout.cables) expect(cable[(index + 1) * skiLift.segments].y).toBeCloseTo(y + height, 10);
    }
  });

  it("sags every span by the same fraction of its length, lowest at mid-span", () => {
    for (const points of layout.cables) {
      const perSpan = skiLift.segments;
      expect(points.length).toBe((layout.pylons.length + 1) * perSpan + 1);
      // No support stands clearly above the top bullwheel (heights round up to half a metre), so the cable
      // never humps into the station.
      expect(Math.max(...points.map(({ y }) => y))).toBeLessThan(points.at(-1)!.y + 0.25);
      for (let span = 0; span <= layout.pylons.length; span++) {
        const from = points[span * perSpan];
        const to = points[(span + 1) * perSpan];
        const middle = points[span * perSpan + perSpan / 2];
        const length = Math.hypot(to.x - from.x, to.z - from.z);
        expect((from.y + to.y) / 2 - middle.y).toBeCloseTo(skiLift.sag * length, 6);
        // Symmetric about the middle.
        const quarter = points[span * perSpan + perSpan / 4 | 0];
        const t = (perSpan / 4 | 0) / perSpan;
        expect(quarter.y).toBeCloseTo(sagHeight(from, to, t), 10);
      }
    }
  });

  it("keeps chairs clear of the ground over the whole loop", () => {
    const { length, chairAt } = layout.loop;
    for (let distance = 0; distance < length; distance += 0.05) {
      const { x, y, z } = chairAt(distance);
      const station = Math.min(...layout.stations.map((s) => Math.hypot(x - s.x, z - s.z)));
      expect(y - surface(x, z)).toBeGreaterThan(station < skiLift.stationApproach + skiLift.gauge / 2 ? 0.8 : 1.2);
    }
  });

  it("turns through both stations and closes the loop without a jump", () => {
    const { points, length, chairAt } = layout.loop;
    let distance = 0;
    for (const [index, to] of points.slice(1).entries()) {
      const from = points[index];
      const span = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
      const chair = chairAt(distance + span / 2);
      expect(chair.x).toBeCloseTo((from.x + to.x) / 2, 10);
      expect(chair.y + skiLift.chairDrop).toBeCloseTo((from.y + to.y) / 2, 10);
      expect(chair.z).toBeCloseTo((from.z + to.z) / 2, 10);
      // The chair faces along the rope, including the turns where both lines join.
      expect(Math.sin(chair.yaw)).toBeCloseTo((to.x - from.x) / Math.hypot(to.x - from.x, to.z - from.z), 10);
      expect(Math.cos(chair.yaw)).toBeCloseTo((to.z - from.z) / Math.hypot(to.x - from.x, to.z - from.z), 10);
      distance += span;
    }
    expect(chairAt(length)).toEqual(chairAt(0));
    const before = chairAt(length - 0.01);
    const after = chairAt(0.01);
    expect(Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z)).toBeLessThan(0.021);
    expect(Math.cos(after.yaw - before.yaw)).toBeGreaterThan(0.999);
  });

  it("clears the station structures and pylon hardware throughout a circuit", () => {
    const { gauge, stationCable, chairDrop } = skiLift;
    const chair = buildChair({ drop: chairDrop }).children.flatMap(modelFaces);
    const supports = [
      ...layout.stations.map(({ kind, x, y, z, yaw }) => ({
        x, y: y - 0.04, z, yaw, model: buildStation({ top: Number(kind === "top"), gauge, cable: stationCable }),
      })),
      ...layout.pylons.map((pylon) => ({ ...pylon, model: buildPylon({ gauge, height: pylon.height }) })),
    ];
    const { chairAt, length } = layout.loop;
    for (const { x, y, z, yaw, model } of supports) {
      const local = new Matrix4().makeRotationY(yaw).setPosition(x, y, z).invert();
      // The bullwheel's square bounds include the empty corners used by the turning chairs.
      const parts = model.children.filter((part) => part.faces.length && part.name !== "bullwheel").map((part) => ({
        name: part.name, box: new Box3().setFromPoints(modelFaces(part).flat()),
      }));
      const hits = new Set<string>();
      // One pose and triangle reused across the circuit: allocating per face made this test slow under load.
      const pose = new Matrix4();
      const triangle = new Triangle();
      for (let distance = 0; distance < length; distance += 0.04) {
        const chairPose = chairAt(distance);
        if (Math.hypot(chairPose.x - x, chairPose.z - z) > 5.5) continue;
        pose.makeRotationY(chairPose.yaw).setPosition(chairPose.x, chairPose.y, chairPose.z).premultiply(local);
        for (const [a, b, c] of chair) {
          triangle.a.copy(a).applyMatrix4(pose);
          triangle.b.copy(b).applyMatrix4(pose);
          triangle.c.copy(c).applyMatrix4(pose);
          for (const { name, box } of parts) if (box.intersectsTriangle(triangle)) hits.add(name);
        }
      }
      expect([...hits], model.name).toEqual([]);
    }
  });

  it("clears scatter along the whole line", () => {
    const { corridor } = layout;
    for (const { x, z } of [...layout.stations, ...layout.pylons, ...layout.loop.points]) {
      const dx = x - corridor.x;
      const dz = z - corridor.z;
      const across = dx * Math.cos(corridor.yaw) - dz * Math.sin(corridor.yaw);
      const along = dx * Math.sin(corridor.yaw) + dz * Math.cos(corridor.yaw);
      expect(Math.abs(across)).toBeLessThan(corridor.halfX);
      expect(Math.abs(along)).toBeLessThan(corridor.halfZ);
    }
  });
});
