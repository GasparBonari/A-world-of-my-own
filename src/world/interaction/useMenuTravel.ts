"use client";

import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Vector3 } from "three";
import { usePlayerStore, type PlayerState } from "../../state/playerStore";
import { useUiStore } from "../../state/uiStore";
import { useWorldStore } from "../../state/worldStore";
import type { PointXZ } from "../collision/colliders";
import { cabin } from "../layout/world";
import { createPlayerState, stepPlayer, type PlayerSpawn, type PlayerWorld } from "../player/controller";
import { arrivalRadius, planMenuWalk } from "./menuTravel";
import type { Interactable } from "./modelInteractions";
import { useSceneFrame } from "../engine/stage";

type Travel = {
  spawn: PlayerSpawn;
  start: PlayerState | null;
  waypoints: PointXZ[];
  stalled: number;
};

export function useMenuTravel(
  items: readonly Interactable[],
  world: PlayerWorld,
  reducedMotion: () => boolean,
  resetInteractions: () => PlayerSpawn | undefined,
) {
  const invalidate = useThree((state) => state.invalidate);
  const focus = useRef<Vector3 | null>(null);
  const travel = useRef<Travel | null>(null);

  useLayoutEffect(() => {
    function cancel() {
      focus.current = travel.current = null;
      useWorldStore.setState({ travelTarget: null });
    }

    const unsubscribePanel = useUiStore.subscribe(({ panel }, previous) => {
      if (!panel && previous.panel) cancel();
    });
    const unsubscribeWorld = useWorldStore.subscribe(({ travelTarget, cameraMode }, previous) => {
      if ((travelTarget && travelTarget !== previous.travelTarget) || cameraMode !== previous.cameraMode) invalidate();
    });
    return () => {
      unsubscribeWorld();
      unsubscribePanel();
      cancel();
    };
  }, [invalidate]);

  useSceneFrame(() => {
    const { travelTarget, arrivalSkipped, view } = useWorldStore.getState();
    if (!travelTarget || arrivalSkipped) return;
    useWorldStore.setState({ travelTarget: null });

    const item = items.find(({ action }) => "panel" in action && action.panel === travelTarget);
    if (!item) return;
    // Both maps are keyed by the layout's cabin interactables.
    const destination = cabin.travel[item.id as keyof typeof cabin.travel];
    const x = cabin.position[0] + destination.stand[0];
    const z = cabin.position[2] + destination.stand[1];
    const ground = world.sampleGround(x, z);
    if (!ground) return;
    const spawn = { position: { x, y: ground.height, z }, facing: Math.atan2(item.position.x - x, item.position.z - z) };
    const start = createPlayerState(resetInteractions() ?? usePlayerStore.getState());
    travel.current = {
      spawn, start, waypoints: planMenuWalk(start.position, spawn.position, world, reducedMotion()),
      stalled: 0,
    };
    focus.current = new Vector3().copy(item.position);
    if ("view" in destination && destination.view !== view) useWorldStore.setState({ view: destination.view });
  }, -6);

  function perform(player: PlayerState, delta: number, reducedMotion: boolean): PlayerState | null {
    const trip = travel.current;
    if (!trip) return null;
    player = trip.start ?? player;
    trip.start = null;
    const point = trip.waypoints[0];
    if (!point || reducedMotion || trip.stalled > 0.6) {
      travel.current = null;
      return createPlayerState(trip.spawn);
    }

    if (!document.hidden) invalidate();
    const x = point.x - player.position.x;
    const z = point.z - player.position.z;
    const distance = Math.hypot(x, z);
    if (distance < arrivalRadius / 2) {
      trip.waypoints.shift();
      trip.stalled = 0;
      return player;
    }
    const divisor = Math.max(distance, 0.5);
    const next = stepPlayer(player, { move: { x: x / divisor, z: z / divisor }, run: false }, world, delta);
    const remaining = Math.hypot(point.x - next.position.x, point.z - next.position.z);
    trip.stalled = remaining < distance - 0.0001 ? 0 : trip.stalled + Math.min(delta, 0.1);
    return next;
  }

  return { focus, perform };
}
