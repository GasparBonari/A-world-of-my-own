"use client";

import { useFrame, useThree, type RootState } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { Raycaster, Vector2, Vector3 } from "three";
import { useInteractionStore } from "../../state/interactionStore";
import { usePlayerStore, type PlayerState } from "../../state/playerStore";
import { useSettingsStore } from "../../state/settingsStore";
import { useUiStore } from "../../state/uiStore";
import { useWorldStore } from "../../state/worldStore";
import { createColliderIndex, type PointXZ } from "../collision/colliders";
import type { InputIntent } from "../engine/inputIntent";
import type { prepareCabin } from "../locations/Cabin";
import { leaveAction, startInteract, startSit, stepAction, type PlayerAction } from "../player/action";
import { findApproach } from "./approach";
import type { Interactable } from "./modelInteractions";
import { rankNearby } from "./selection";

type CabinLocation = ReturnType<typeof prepareCabin>;

// A seated interaction starts its sit once the player is this close to the stand point.
const seatReach = 0.3;
// If a walk to the stand point stalls this close, the sit covers the rest.
const seatStallReach = 1.2;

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
  let action: PlayerAction | null = null;
  let acting: Interactable | undefined;
  // Picked while seated or mid-reach: approached once the current action ends.
  let queued: Interactable | undefined;

  const distanceTo = (from: PointXZ, to: PointXZ) => Math.hypot(to.x - from.x, to.z - from.z);

  function walkTo(item: Interactable, position: PlayerState["position"]) {
    const goal = item.seat ? { point: item.seat.stand.position, radius: seatReach } : { point: item.position, radius: item.radius };
    waypoints = findApproach(position, goal.point, goal.radius, colliders, ({ x, z }) => {
      zonePoint.set(x, position.y + 0.02, z).applyMatrix4(location.zone);
      return Math.abs(zonePoint.x) <= 1 && Math.abs(zonePoint.z) <= 1;
    });
    destination = waypoints.length || distanceTo(position, goal.point) <= goal.radius ? item : undefined;
    bestDistance = Infinity;
    stalled = 0;
    return destination !== undefined;
  }

  function begin(item: Interactable, player: PlayerState) {
    cycled = item.id;
    destination = undefined;
    if (!item.seat) {
      action = startInteract(player, item.position);
      acting = item;
    } else if (distanceTo(player.position, item.seat.stand.position) <= seatReach) {
      action = startSit(player, item.seat);
      acting = item;
    } else if (!walkTo(item, player.position)) {
      // No route to the seat: open the section rather than ignore the request.
      useUiStore.getState().open(item.target);
    }
  }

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
      if (action) queued = item;
      else walkTo(item, usePlayerStore.getState().position);
      return;
    }
  }

  function resolveIntent(player: PlayerState, intent: InputIntent, blocked: boolean, delta: number): InputIntent {
    const store = useInteractionStore.getState();
    if (store.requested) useInteractionStore.setState({ requested: null });

    const inside = useWorldStore.getState().interior;
    const manualMove = intent.cancel || intent.move.x || intent.move.z;
    if (blocked || !inside || manualMove) destination = undefined;
    if (blocked || !inside || manualMove) queued = undefined;
    if (!inside) {
      cycled = undefined;
      action = null;
    }
    if (blocked) return intent;
    if (queued && queued === acting && action?.kind === "type") {
      useUiStore.getState().open(queued.target);
      queued = undefined;
      return intent;
    }
    if (action && (manualMove || queued)) action = leaveAction(action);

    const nearby = inside ? rankNearby(player, location.interactables) : [];
    const manual = nearby.find(({ id }) => id === cycled);
    const focused = nearby.find((item) => item === destination) ?? manual ?? nearby[0] ?? null;
    cycled = manual?.id;
    if (store.focused !== focused || store.nearby.length !== nearby.length ||
      nearby.some((item, index) => item !== store.nearby[index])) {
      useInteractionStore.setState({ nearby, focused });
    }

    const requested = nearby.find((item) => item === store.requested || (item === destination && !item.seat)) ??
      (intent.interact ? focused : null);
    if (action) {
      if (!requested) return intent;
      // Asking again while seated reopens the section without standing up.
      if (action.kind === "type" && requested === acting) useUiStore.getState().open(requested.target);
      else if (requested !== acting) {
        queued = requested;
        action = leaveAction(action);
      }
      return intent;
    }
    if (queued) {
      const next = queued;
      queued = undefined;
      if (nearby.includes(next) && !next.seat) begin(next, player);
      else walkTo(next, player.position);
      return intent;
    }
    if (requested) {
      begin(requested, player);
      return intent;
    }

    if (!destination) return intent;
    if (destination.seat && distanceTo(player.position, destination.seat.stand.position) <= seatReach) {
      begin(destination, player);
      return intent;
    }
    if (waypoints.length > 1 && distanceTo(player.position, waypoints[0]) < 0.15) {
      waypoints.shift();
      bestDistance = Infinity;
    }
    const goal = waypoints[0] ?? (destination.seat ? destination.seat.stand.position : destination.position);
    const x = goal.x - player.position.x;
    const z = goal.z - player.position.z;
    const distance = Math.hypot(x, z);
    if (distance < bestDistance - 0.01) {
      bestDistance = distance;
      stalled = 0;
    } else {
      stalled += Math.min(delta, 0.1);
      if (stalled > 0.4) {
        const item = destination;
        destination = undefined;
        if (item.seat && distanceTo(player.position, item.seat.stand.position) <= seatStallReach) {
          action = startSit(player, item.seat);
          acting = item;
        }
        return intent;
      }
    }
    const divisor = Math.max(distance, 0.5);
    return { ...intent, move: { x: x / divisor, z: z / divisor }, run: false };
  }

  function perform(player: PlayerState, delta: number, reducedMotion: boolean): PlayerState | null {
    if (!action) return null;
    const step = stepAction(action, delta, reducedMotion);
    action = step.action;
    if (step.opens && acting) useUiStore.getState().open(acting.target);
    if (!action) acting = undefined;
    return {
      position: step.placement.position,
      facing: step.placement.facing,
      velocity: { x: 0, z: 0 },
      state: step.state,
    };
  }

  function resetForTravel() {
    const stand = action?.seat?.stand;
    action = null;
    acting = undefined;
    queued = undefined;
    destination = undefined;
    cycled = undefined;
    useInteractionStore.setState(useInteractionStore.getInitialState());
    return stand;
  }

  return { cycle, tap, resolveIntent, perform, resetForTravel };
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

  const view = useMemo(() => new Vector3(), []);
  // The first-visit marker over the door, published only when it moves by 0.5 % of the viewport.
  useFrame(({ camera }) => {
    const { marker } = useInteractionStore.getState();
    const { arrival, interior } = useWorldStore.getState();
    if (arrival !== "landed" || interior || useSettingsStore.getState().cabinFound) {
      if (marker) useInteractionStore.setState({ marker: null });
      return;
    }
    const behind = view.copy(location.door).applyMatrix4(camera.matrixWorldInverse).z > 0;
    view.copy(location.door).project(camera);
    const x = (1 + view.x) * 50;
    const y = (1 - view.y) * 50;
    if (!marker || marker.behind !== behind || Math.abs(marker.x - x) >= 0.5 || Math.abs(marker.y - y) >= 0.5) {
      useInteractionStore.setState({ marker: { x, y, behind } });
    }
  }, 2);

  return interactions;
}
