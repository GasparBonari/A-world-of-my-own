"use client";

import { useThree, type RootState } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { Raycaster, Vector2, Vector3 } from "three";
import { useInteractionStore, type InteractionFocus } from "../../state/interactionStore";
import { usePlayerStore, type PlayerState } from "../../state/playerStore";
import { useSettingsStore } from "../../state/settingsStore";
import { useUiStore } from "../../state/uiStore";
import { useWorldStore } from "../../state/worldStore";
import { createColliderIndex, type PointXZ } from "../collision/colliders";
import type { InputIntent } from "../engine/inputIntent";
import type { prepareOutdoorProps } from "../locations/Bridge";
import type { prepareCabin } from "../locations/Cabin";
import { leaveAction, startInteract, startSit, stepAction, type PlayerAction } from "../player/action";
import { canStepTo, type PlayerWorld } from "../player/controller";
import { findApproach } from "./approach";
import { eggs } from "./eggs";
import type { Interactable } from "./modelInteractions";
import { rankNearby } from "./selection";
import { useSceneFrame } from "../engine/stage";

type CabinLocation = ReturnType<typeof prepareCabin>;
type OutdoorLocation = ReturnType<typeof prepareOutdoorProps>;

// A seated interaction starts its sit once the player is this close to the stand point.
const seatReach = 0.3;
// If a walk to the stand point stalls this close, the sit covers the rest.
const seatStallReach = 1.2;
// Keep searches around the picked prop, including on an open stretch of terrain.
const outdoorApproachRange = 12;
// An easter egg's note closes once the player is this far beyond the egg's reach.
const noteReach = 2;
// Where the shown note's egg is.
let noteAt: Interactable | undefined;

function activate(item: Interactable) {
  const { action } = item;
  if ("panel" in action) useUiStore.getState().open(action.panel);
  else if ("game" in action) useWorldStore.getState().startGame(action.game);
  else {
    const note = eggs.activate(action, performance.now() / 1000);
    noteAt = note ? item : undefined;
    useInteractionStore.setState({ note: note ?? null });
  }
}

/** Closes the note when the player cancels or walks away from its egg. */
function closeNote(player: PlayerState, cancel: boolean) {
  if (!useInteractionStore.getState().note) return;
  const far = !noteAt || Math.hypot(player.position.x - noteAt.position.x, player.position.z - noteAt.position.z) >
    noteAt.radius + noteReach;
  if (cancel || far) {
    noteAt = undefined;
    useInteractionStore.setState({ note: null });
  }
}

function createInteractions(cabin: CabinLocation, outdoor: OutdoorLocation, get: () => RootState) {
  const ray = new Raycaster();
  const pointer = new Vector2();
  const zonePoint = new Vector3();
  const cabinColliders = createColliderIndex([...cabin.colliders, ...cabin.furnitureColliders]);
  let world: PlayerWorld | undefined;
  let cycled: InteractionFocus | undefined;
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
    if (!world) return false;
    const goal = item.seat ? { point: item.seat.stand.position, radius: seatReach } : { point: item.position, radius: item.radius };
    const inside = useWorldStore.getState().interior;
    const { nearby, sampleGround } = world;
    waypoints = findApproach(position, goal.point, goal.radius, inside ? cabinColliders : nearby, ({ x, z }, from) => {
      if (inside) {
        zonePoint.set(x, position.y + 0.02, z).applyMatrix4(cabin.zone);
        return Math.abs(zonePoint.x) <= 1 && Math.abs(zonePoint.z) <= 1;
      }
      return distanceTo({ x, z }, goal.point) <= outdoorApproachRange &&
        canStepTo(sampleGround(x, z), sampleGround(from.x, from.z)?.height ?? position.y);
    });
    destination = waypoints.length || distanceTo(position, goal.point) <= goal.radius ? item : undefined;
    bestDistance = Infinity;
    stalled = 0;
    return destination !== undefined;
  }

  function begin(item: Interactable, player: PlayerState) {
    cycled = item;
    destination = undefined;
    if (!item.seat) {
      action = startInteract(player, item.position);
      acting = item;
    } else if (distanceTo(player.position, item.seat.stand.position) <= seatReach) {
      action = startSit(player, item.seat);
      acting = item;
    } else if (!walkTo(item, player.position)) {
      // No route to the seat: open the section rather than ignore the request.
      activate(item);
    }
  }

  function cycle() {
    const { nearby, focused } = useInteractionStore.getState();
    if (nearby.length < 2) return false;
    const index = focused ? nearby.indexOf(focused) : -1;
    const next = nearby[(index + 1) % nearby.length];
    cycled = next;
    useInteractionStore.setState({ focused: next });
    return true;
  }

  function tap(x: number, y: number) {
    const inside = useWorldStore.getState().interior;
    const location = inside ? cabin : outdoor;
    const { position } = usePlayerStore.getState();
    if (!inside && !location.interactables.some((item) => distanceTo(position, item.position) <= outdoorApproachRange)) return;
    const { gl, camera } = get();
    const bounds = gl.domElement.getBoundingClientRect();
    const fade = inside ? cabin.mesh.geometry.getAttribute("worldFade") : undefined;
    // A small screen-space allowance helps with flat objects such as the notebook.
    for (const [dx, dy] of [[0, 0], [0, -7], [0, 7], [-7, 0], [7, 0]]) {
      pointer.set((x + dx - bounds.left) / bounds.width * 2 - 1, 1 - (y + dy - bounds.top) / bounds.height * 2);
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObject(location.mesh, false).find(({ face }) => face && (!fade || fade.getX(face.a) < 0.8));
      const item = hit?.face && location.itemAtVertex(hit.face.a, hit.point);
      if (!item) continue;
      if (action) queued = item;
      else walkTo(item, position);
      return;
    }
  }

  function resolveIntent(player: PlayerState, intent: InputIntent, blocked: boolean, delta: number): InputIntent {
    const store = useInteractionStore.getState();
    if (store.requested) useInteractionStore.setState({ requested: null });
    closeNote(player, intent.cancel);

    const { interactables } = useWorldStore.getState().interior ? cabin : outdoor;
    const manualMove = intent.cancel || intent.move.x || intent.move.z;
    if (blocked || manualMove || (destination && !interactables.includes(destination))) destination = undefined;
    if (blocked || manualMove || (queued && !interactables.includes(queued))) queued = undefined;
    if (acting && !interactables.includes(acting)) {
      action = null;
      acting = undefined;
    }
    if (blocked) return intent;
    if (queued && queued === acting && action?.kind === "type") {
      activate(queued);
      queued = undefined;
      return intent;
    }
    if (action && (manualMove || queued)) action = leaveAction(action);

    const nearby = rankNearby(player, interactables);
    const manual = nearby.find((item) => item === cycled);
    const focused = nearby.find((item) => item === destination) ?? manual ?? nearby[0] ?? null;
    cycled = manual;
    if (store.focused !== focused || store.nearby.length !== nearby.length ||
      nearby.some((item, index) => item !== store.nearby[index])) {
      useInteractionStore.setState({ nearby, focused });
    }

    const requested = nearby.find((item) => item === store.requested || (item === destination && !item.seat)) ??
      (intent.interact ? focused : null);
    if (action) {
      if (!requested) return intent;
      // Asking again while seated reopens the section without standing up.
      if (action.kind === "type" && requested === acting) activate(requested);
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
    if (step.opens && acting) activate(acting);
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

  return { cycle, tap, resolveIntent, perform, resetForTravel, setWorld: (next: PlayerWorld) => { world = next; } };
}

export function useLocationInteractions(cabin: CabinLocation, outdoor: OutdoorLocation, world: PlayerWorld) {
  const get = useThree((state) => state.get);
  const interactions = useMemo(() => createInteractions(cabin, outdoor, get), [get, cabin, outdoor]);
  useLayoutEffect(() => interactions.setWorld(world), [interactions, world]);

  useLayoutEffect(() => () => useInteractionStore.setState(useInteractionStore.getInitialState()), [interactions]);
  const point = useMemo(() => new Vector3(), []);
  useSceneFrame(({ camera }) => {
    const { focused, point: previous } = useInteractionStore.getState();
    const { interactables } = useWorldStore.getState().interior ? cabin : outdoor;
    const item = interactables.find((item) => item === focused);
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
  useSceneFrame(({ camera }) => {
    const { marker } = useInteractionStore.getState();
    const { arrival, interior, map } = useWorldStore.getState();
    if (arrival !== "landed" || map || interior || useSettingsStore.getState().cabinFound) {
      if (marker) useInteractionStore.setState({ marker: null });
      return;
    }
    const behind = view.copy(cabin.door).applyMatrix4(camera.matrixWorldInverse).z > 0;
    view.copy(cabin.door).project(camera);
    const x = (1 + view.x) * 50;
    const y = (1 - view.y) * 50;
    if (!marker || marker.behind !== behind || Math.abs(marker.x - x) >= 0.5 || Math.abs(marker.y - y) >= 0.5) {
      useInteractionStore.setState({ marker: { x, y, behind } });
    }
  }, 2);

  return interactions;
}
