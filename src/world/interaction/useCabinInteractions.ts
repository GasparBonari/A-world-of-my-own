"use client";

import { useFrame, useThree, type RootState } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { Raycaster, Vector2, Vector3 } from "three";
import { useInteractionStore } from "../../state/interactionStore";
import { usePlayerStore, type PlayerState } from "../../state/playerStore";
import { useUiStore } from "../../state/uiStore";
import { useWorldStore } from "../../state/worldStore";
import { createColliderIndex, type PointXZ } from "../collision/colliders";
import type { InputIntent } from "../engine/inputIntent";
import type { prepareCabin } from "../locations/Cabin";
import { findApproach } from "./approach";
import type { Interactable } from "./modelInteractions";
import { rankNearby } from "./selection";

type CabinLocation = ReturnType<typeof prepareCabin>;

function createInteractions(location: CabinLocation, get: () => RootState) {
  const ray = new Raycaster();
  const pointer = new Vector2();
  const zonePoint = new Vector3();
  const colliders = createColliderIndex([...location.colliders, ...location.furnitureColliders]);
  let cycled: string | undefined;
  let destination: Interactable | undefined;
  let waypoints: PointXZ[] = [];
  let bestDistance = Infinity;
  let stalled = 0;

  function cycle() {
    const { nearby, focused } = useInteractionStore.getState();
    if (nearby.length < 2) return false;
    const index = focused ? nearby.indexOf(focused) : -1;
    const next = nearby[(index + 1) % nearby.length];
    cycled = next.id;
    useInteractionStore.setState({ focused: next });
    return true;
  }

  function tap(x: number, y: number) {
    if (!useWorldStore.getState().interior) return;
    const { gl, camera } = get();
    const bounds = gl.domElement.getBoundingClientRect();
    const fade = location.mesh.geometry.getAttribute("worldFade");
    // A small screen-space allowance helps with flat objects such as the notebook.
    for (const [dx, dy] of [[0, 0], [0, -7], [0, 7], [-7, 0], [7, 0]]) {
      pointer.set((x + dx - bounds.left) / bounds.width * 2 - 1, 1 - (y + dy - bounds.top) / bounds.height * 2);
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObject(location.mesh, false).find(({ face }) => face && fade.getX(face.a) < 0.8);
      const item = hit?.face && location.itemAtVertex(hit.face.a);
      if (!item) continue;
      const { position } = usePlayerStore.getState();
      waypoints = findApproach(position, item.position, item.radius, colliders, ({ x, z }) => {
        zonePoint.set(x, position.y + 0.02, z).applyMatrix4(location.zone);
        return Math.abs(zonePoint.x) <= 1 && Math.abs(zonePoint.z) <= 1;
      });
      destination = waypoints.length || Math.hypot(position.x - item.position.x, position.z - item.position.z) <= item.radius
        ? item : undefined;
      bestDistance = Infinity;
      stalled = 0;
      return;
    }
  }

  function resolveIntent(player: PlayerState, intent: InputIntent, blocked: boolean, delta: number): InputIntent {
    const store = useInteractionStore.getState();
    if (store.requested) useInteractionStore.setState({ requested: null });

    const inside = useWorldStore.getState().interior;
    if (blocked || !inside || intent.cancel || intent.move.x || intent.move.z) destination = undefined;
    if (!inside) cycled = undefined;
    if (blocked) return intent;

    const nearby = inside ? rankNearby(player, location.interactables) : [];
    const manual = nearby.find(({ id }) => id === cycled);
    const focused = nearby.find((item) => item === destination) ?? manual ?? nearby[0] ?? null;
    cycled = manual?.id;
    if (store.focused !== focused || store.nearby.length !== nearby.length ||
      nearby.some((item, index) => item !== store.nearby[index])) {
      useInteractionStore.setState({ nearby, focused });
    }

    const requested = nearby.find((item) => item === store.requested || item === destination) ??
      (intent.interact ? focused : null);
    if (requested) {
      cycled = requested.id;
      destination = undefined;
      useUiStore.getState().open(requested.target);
      return intent;
    }

    if (!destination) return intent;
    if (waypoints.length > 1 && Math.hypot(waypoints[0].x - player.position.x, waypoints[0].z - player.position.z) < 0.15) {
      waypoints.shift();
      bestDistance = Infinity;
    }
    const { x: goalX, z: goalZ } = waypoints[0] ?? destination.position;
    const x = goalX - player.position.x;
    const z = goalZ - player.position.z;
    const distance = Math.hypot(x, z);
    if (distance < bestDistance - 0.01) {
      bestDistance = distance;
      stalled = 0;
    } else {
      stalled += Math.min(delta, 0.1);
      if (stalled > 0.4) {
        destination = undefined;
        return intent;
      }
    }
    const divisor = Math.max(distance, 0.5);
    return { ...intent, move: { x: x / divisor, z: z / divisor }, run: false };
  }

  return { cycle, tap, resolveIntent };
}

export function useCabinInteractions(location: CabinLocation) {
  const get = useThree((state) => state.get);
  const interactions = useMemo(() => createInteractions(location, get), [get, location]);

  useLayoutEffect(() => () => useInteractionStore.setState(useInteractionStore.getInitialState()), [interactions]);
  const point = useMemo(() => new Vector3(), []);
  useFrame(({ camera }) => {
    const { focused, point: previous } = useInteractionStore.getState();
    const item = location.interactables.find(({ id }) => id === focused?.id);
    if (!item) {
      if (previous) useInteractionStore.setState({ point: null });
      return;
    }
    point.copy(item.label).project(camera);
    const x = (1 + point.x) * 50;
    const y = (1 - point.y) * 50;
    const visible = point.z >= -1 && point.z <= 1 && x >= 0 && x <= 100 && y >= 0 && y <= 100;
    if (visible && (previous?.x !== x || previous.y !== y)) useInteractionStore.setState({ point: { x, y } });
    else if (!visible && previous) useInteractionStore.setState({ point: null });
  }, 2);

  return interactions;
}
