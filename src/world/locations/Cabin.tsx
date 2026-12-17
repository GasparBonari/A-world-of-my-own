"use client";

import { useLayoutEffect, useMemo } from "react";
import { Box3, DynamicDrawUsage, Mesh, MeshDepthMaterial, Uint8BufferAttribute, Vector3, type Group, type Material, type Object3D } from "three";
import { usePlayerStore } from "../../state/playerStore";
import { useWorldStore } from "../../state/worldStore";
import { cabinCameraBounds } from "../assets/cabinCameraBounds";
import { mergeModelGeometry } from "../assets/mergeModelGeometry";
import { readModelColliders } from "../assets/modelColliders";
import { parseNodeName } from "../assets/nodeNames";
import { interactableAtVertex, readInteractables, readSeat, type Interactable, type InteractionRange } from "../interaction/modelInteractions";
import { cabin, cabinPropModels } from "../layout/world";
import type { Seat } from "../player/action";
import {
  worldFadeAttribute, worldFadeDiscard, worldFadeThreshold, worldFadeVarying, worldFadeVertex,
} from "../materials/worldMaterial.glsl";
import { cameraFacingWalls } from "./cabinCutaway";
import { useSceneFrame } from "../engine/stage";

function createCabinDepthMaterial() {
  const depth = new MeshDepthMaterial();
  depth.onBeforeCompile = (shader) => {
    shader.vertexShader = worldFadeAttribute + worldFadeVarying + shader.vertexShader.replace(
      "#include <project_vertex>", `#include <project_vertex>\n${worldFadeVertex}`,
    );
    shader.fragmentShader = worldFadeVarying + worldFadeThreshold + shader.fragmentShader.replace(
      "#include <alphatest_fragment>", `#include <alphatest_fragment>\n${worldFadeDiscard}`,
    );
  };
  return depth;
}

export function prepareCabin(scene: Group, props: readonly Group[], material: Material) {
  const model = scene.clone();
  model.position.set(...cabin.position);
  const colliders = readModelColliders(model);
  const buildings = cabinCameraBounds(model);
  const parts = new Map<string, Mesh[]>([["", []]]);
  const interactiveParts = new Map<Mesh, readonly Interactable[]>();
  const interactables: Interactable[] = [];

  function collect(node: Object3D, group: string, items?: readonly Interactable[]) {
    const name = parseNodeName(node.name);
    if (name?.prefix === "cut") group = name.id;
    if (node instanceof Mesh) {
      if (items?.length) interactiveParts.set(node, items);
      const meshes = parts.get(group);
      if (meshes) meshes.push(node);
      else parts.set(group, [node]);
    }
    for (const child of node.children) collect(child, group, items);
  }

  function createProp(name: string, position: readonly [number, number, number], yaw = 0) {
    const prop = props[cabinPropModels.indexOf(name)].clone();
    prop.position.set(...position);
    prop.rotation.y = yaw;
    return prop;
  }

  collect(model, "");
  // The merged exterior props stand outside the walls, but their bounds reach 2.5 m into the room.
  const interiorBuildings = cabinCameraBounds(model,
    new Set(parts.get("")?.filter((mesh) => mesh.parent?.name !== "exterior_details")));
  const [x, y, z] = cabin.position;
  for (const { model, x, z, height = 0, yaw } of cabin.decorations) {
    const prop = createProp(model, [x, y + height, z], yaw);
    colliders.push(...readModelColliders(prop));
    collect(prop, "");
  }
  const seatModels = new Set<string>(Object.values(cabin.seats));
  const seats = new Map<string, Seat>();
  const furnitureColliders = cabin.furnishings.flatMap(({ model, at, yaw, wall }) => {
    const prop = createProp(model, [x + at[0], y + at[1], z + at[2]], yaw);
    const seat = seatModels.has(model) ? readSeat(prop) : undefined;
    if (seat) seats.set(model, seat);
    const footprints = readModelColliders(prop);
    if (!wall && footprints.length) interiorBuildings.push(new Box3().setFromObject(prop, true));
    const items = readInteractables(prop, cabin.interactions);
    interactables.push(...items);
    collect(prop, wall ? `wall_${wall}` : "", items);
    return footprints;
  });
  for (const item of interactables) {
    const seatModel = Object.hasOwn(cabin.seats, item.id) ? cabin.seats[item.id as keyof typeof cabin.seats] : undefined;
    if (!seatModel) continue;
    item.seat = seats.get(seatModel);
    if (!item.seat) throw new Error(`The ${seatModel} model needs spawn_seat and spawn_seat_stand for ${item.id}.`);
  }

  function marker(name: string) {
    const node = model.getObjectByName(name);
    if (!node) throw new Error(`The cabin model is missing ${name}.`);
    return node.matrixWorld;
  }

  function spawn(id: "door_outside" | "door_inside") {
    const matrix = marker(`spawn_${id}`).elements;
    return {
      position: { x: matrix[12], y: matrix[13], z: matrix[14] },
      facing: Math.atan2(matrix[8], matrix[10]),
    };
  }

  const zone = marker("zone_interior").clone().invert();
  const chimney = new Vector3().setFromMatrixPosition(marker("fx_chimney"));
  const door = new Vector3().setFromMatrixPosition(marker("fx_door"));
  const doorSpawns = { outside: spawn("door_outside"), inside: spawn("door_inside") };
  const interiorFocus = new Vector3(x, y, z).add(new Vector3(...cabin.interiorFocus));
  const mesh = new Mesh(mergeModelGeometry([...parts.values()].flat()), material);
  let end = 0;
  const hitRanges: InteractionRange[] = [];
  const ranges = [...parts].flatMap(([group, meshes]) => {
    const start = end;
    for (const part of meshes) {
      const start = end;
      end += part.geometry.getAttribute("position").count;
      const items = interactiveParts.get(part);
      if (items) hitRanges.push({ start, end, items });
    }
    return group ? [{ group, start, end, fade: 0 }] : [];
  });
  const fades = new Uint8BufferAttribute(new Uint8Array(end), 1, true).setUsage(DynamicDrawUsage);
  const roof = ranges.find(({ group }) => group === "roof");
  mesh.geometry.setAttribute("worldFade", fades);
  const depth = createCabinDepthMaterial();
  mesh.customDepthMaterial = depth;
  mesh.castShadow = mesh.receiveShadow = true;

  return {
    mesh, zone, chimney, door, interiorFocus, doorSpawns, colliders, furnitureColliders, buildings, interiorBuildings, interactables,
    roofFade: () => roof?.fade ?? 0,
    itemAtVertex(vertex: number, point: Vector3) {
      return interactableAtVertex(hitRanges, vertex, point);
    },
    updateCutaway(yaw: number, inside: boolean, step: number) {
      const walls = cameraFacingWalls(yaw);
      for (const range of ranges) {
        const { group, start, end, fade } = range;
        const goal = inside && (group === "roof" || walls.some((wall) => group === `wall_${wall}`)) ? 1 : 0;
        range.fade = fade + Math.sign(goal - fade) * Math.min(step, Math.abs(goal - fade));
        const value = Math.round(range.fade * 255);
        if (value === Math.round(fade * 255)) continue;
        fades.array.fill(value, start, end);
        fades.addUpdateRange(start, end - start);
        fades.needsUpdate = true;
      }
    },
    dispose() {
      mesh.geometry.dispose();
      depth.dispose();
    },
  };
}

export function Cabin({ location, reducedMotion }: {
  location: ReturnType<typeof prepareCabin>;
  reducedMotion: () => boolean;
}) {
  const point = useMemo(() => new Vector3(), []);
  useLayoutEffect(() => () => useWorldStore.getState().setInterior(false), []);

  useSceneFrame(() => {
    const world = useWorldStore.getState();
    const { x, y, z } = usePlayerStore.getState().position;
    // Sample just above the floor so quantised deck and zone heights agree.
    point.set(x, y + 0.02, z).applyMatrix4(location.zone);
    const inside = Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) <= 1;
    if (inside !== world.interior) world.setInterior(inside);
  }, -2.5);

  useSceneFrame(({ camera }, delta) => {
    const { interior, map, status } = useWorldStore.getState();
    camera.getWorldDirection(point);
    const step = status !== "ready" || reducedMotion() ? 1 : delta / 0.18;
    location.updateCutaway(Math.atan2(-point.x, -point.z), interior && map !== "open", step);
  }, -1);

  return <primitive object={location.mesh} />;
}
