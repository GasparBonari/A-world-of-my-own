"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import type { Group } from "three";
import { gameInput, useGameStore } from "../../state/gameStore";
import type { Atlas } from "../../world/materials/atlas";
import type { AtlasFace, Point3 } from "../../world/materials/atlasGeometry";
import type { GameKit } from "../../world/gameKit";
import type { GameProps } from "../GameScene";
import { hopAt, startStubRun, stepStubRun, stubSlope, type StubRun } from "./stubRun";

const { length, halfWidth, grade } = stubSlope;
// The run is centred on the origin, inside the sky's cloud belt.
const startZ = length / 2;
const surfaceY = (z: number) => z * grade;
const cell = 4;

function quad(corners: readonly [Point3, Point3, Point3, Point3], swatch: AtlasFace["cell"]): AtlasFace[] {
  const [a, b, c, d] = corners;
  return [{ points: [a, b, c], cell: swatch }, { points: [a, c, d], cell: swatch }];
}

/** Snow from the start gate to past the finish, in 4 m quads, counter-clockwise from above. */
function slopeFaces(): AtlasFace[] {
  const faces: AtlasFace[] = [];
  const edge = halfWidth + 8;
  for (let z = startZ + 12; z > startZ - length - 30; z -= cell) {
    for (let x = -edge; x < edge; x += cell) {
      const far = z - cell;
      faces.push(...quad([
        [x, surfaceY(far), far], [x, surfaceY(z), z], [x + cell, surfaceY(z), z], [x + cell, surfaceY(far), far],
      ], "tile_snow_ground"));
    }
  }
  // A checkered finish band a little proud of the snow.
  const finish = startZ - length;
  for (let x = -halfWidth - 1, index = 0; x < halfWidth + 1; x += 1, index++) {
    for (let row = 0; row < 2; row++) {
      const near = finish + row;
      const far = near - 1;
      const lift = 0.02;
      faces.push(...quad([
        [x, surfaceY(far) + lift, far], [x, surfaceY(near) + lift, near],
        [x + 1, surfaceY(near) + lift, near], [x + 1, surfaceY(far) + lift, far],
      ], (index + row) % 2 ? "cloth_0" : "snow_3"));
    }
  }
  return faces;
}

/** Flat faces in atlas cells. Ground tiles map one cell per metre from above, as on the terrain. */
function createGeometry(kit: GameKit, atlas: Atlas, faces: readonly AtlasFace[]) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const cells: number[] = [];
  for (const { points, cell } of faces) {
    for (const [x, y, z] of points) {
      positions.push(x, y, z);
      uvs.push(x, z);
      cells.push(...atlas.cells[cell]);
    }
  }
  const geometry = new kit.BufferGeometry();
  geometry.setAttribute("position", new kit.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new kit.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("uv1", new kit.Float32BufferAttribute(cells, 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** An axis-aligned box with outward faces. */
function boxFaces([x0, y0, z0]: Point3, [x1, y1, z1]: Point3, swatch: AtlasFace["cell"]): AtlasFace[] {
  return [
    ...quad([[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], swatch),
    ...quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], swatch),
    ...quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], swatch),
    ...quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], swatch),
    ...quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], swatch),
    ...quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], swatch),
  ];
}

/** A placeholder rider: a board across the slope and a body, until the 8.4b models. */
function riderFaces(): AtlasFace[] {
  return [
    ...boxFaces([-0.7, 0, -0.15], [0.7, 0.06, 0.15], "wood_1"),
    ...boxFaces([-0.2, 0.06, -0.14], [0.2, 0.95, 0.14], "mustard_2"),
    ...boxFaces([-0.15, 0.95, -0.12], [0.15, 1.25, 0.12], "skin_2"),
  ];
}

function place(run: StubRun, rider: Group, camera: GameProps["camera"], focus: GameProps["camera"]["position"]) {
  const z = startZ - run.distance;
  const ground = surfaceY(z);
  rider.position.set(run.lateral, ground + hopAt(run.air), z);
  focus.set(run.lateral, ground, z);
  // Chase from behind and above. The snow sliding sideways shows the steering, and a portrait phone keeps the rider.
  camera.position.set(run.lateral, surfaceY(z + 6.5) + 2.6, z + 6.5);
  camera.lookAt(run.lateral, surfaceY(z - 8) + 0.6, z - 8);
}

export function StubGame({ kit, camera, quality, reducedMotion }: GameProps) {
  const { Sky, Sun, goldenHour } = kit;
  const atlas = kit.useAtlas();
  const material = useMemo(() => kit.createWorldMaterial(atlas, { swatch: goldenHour.sky.bands[0] }), [kit, atlas, goldenHour]);
  const slope = useMemo(() => createGeometry(kit, atlas, slopeFaces()), [kit, atlas]);
  const body = useMemo(() => createGeometry(kit, atlas, riderFaces()), [kit, atlas]);
  const focus = useMemo(() => new kit.Vector3(), [kit]);
  const rider = useRef<Group>(null);
  const run = useRef(startStubRun());
  useLayoutEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => () => slope.dispose(), [slope]);
  useLayoutEffect(() => () => body.dispose(), [body]);

  useLayoutEffect(() => {
    if (rider.current) place(run.current, rider.current, camera, focus);
    // Start and Retry begin at the top. Resuming from a pause keeps the run.
    return useGameStore.subscribe(({ session }, previous) => {
      const from = previous.session?.phase;
      if (session?.phase === "countdown" && (from === "intro" || from === "result")) run.current = startStubRun();
    });
  }, [camera, focus]);

  kit.useSceneFrame((_, delta) => {
    const { session, send } = useGameStore.getState();
    if (session?.phase === "playing") {
      const step = stepStubRun(run.current, {
        left: gameInput.isHeld("left"),
        right: gameInput.isHeld("right"),
        brake: gameInput.isHeld("brake"),
        jump: gameInput.takePress("jump"),
        trick: gameInput.takePress("trick"),
      }, delta);
      run.current = step.run;
      for (const event of step.events) send({ type: "score", event });
      if (step.finished) send({ type: "finish" });
    }
    if (rider.current) place(run.current, rider.current, camera, focus);
  });

  return (
    <>
      <Sky atlas={atlas} preset={goldenHour} quality={quality} reducedMotion={reducedMotion} />
      <Sun preset={goldenHour} focus={focus} />
      <mesh geometry={slope} material={material} receiveShadow />
      <group ref={rider}>
        <mesh geometry={body} material={material} castShadow receiveShadow />
      </group>
    </>
  );
}
