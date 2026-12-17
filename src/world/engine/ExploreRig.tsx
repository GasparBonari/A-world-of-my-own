"use client";

import { damp3 } from "maath/easing";
import { useMemo, useRef, type RefObject } from "react";
import { Vector3, type PerspectiveCamera } from "three";
import { usePlayerStore } from "../../state/playerStore";
import { useWorldStore } from "../../state/worldStore";
import { shortestYawDelta } from "./cameraPresets";
import {
  clearExplorePosition, createExploreOrbit, exploreDistances, exploreFocusHeight, explorePosition,
  placeExploreCamera, stepExploreOrbit, type CameraBounds,
} from "./exploreCamera";
import type { WorldInput } from "./input";
import { useSceneFrame } from "./stage";

export type ExploreRigOptions = {
  buildings: readonly CameraBounds[];
  interior?: { buildings: readonly CameraBounds[]; distances: readonly [number, number] };
  heightAt: (x: number, z: number) => number;
  input: RefObject<WorldInput | null>;
  initialYaw?: number;
  initialPitch?: number;
};

const minimumArm = 0.95;
const minimumRoomArm = 1.8;
const surfShoulder = 22 * Math.PI / 180;
const surfPitch = 25 * Math.PI / 180;
const frameStep = (delta: number) => Math.max(0, Math.min(delta, 0.05));

export function ExploreRig({ camera, focus, buildings, interior, heightAt, input, initialYaw, initialPitch, reducedMotion }:
  ExploreRigOptions & { camera: PerspectiveCamera; focus: Vector3; reducedMotion: () => boolean }) {
  const aim = useMemo(() => new Vector3(), []);
  const anchor = useMemo(() => new Vector3(), []);
  const smoothedArm = useRef<number | null>(null);
  const tilt = useRef(0);
  const orbit = useRef<ReturnType<typeof createExploreOrbit> | null>(null);
  const opening = useRef({ yaw: initialYaw, pitch: initialPitch });
  const lastSpawn = useRef(useWorldStore.getState().startAt);
  const lastSurf = useRef(false);
  const savedOrbit = useRef<{ yaw: number; pitch: number } | null>(null);

  useSceneFrame(({ camera: active }, delta) => {
    const { game, gameCamera, map, startAt } = useWorldStore.getState();
    const surfing = game === "surf";
    const returning = lastSurf.current && !surfing;
    if (surfing && !lastSurf.current && gameCamera === "explore" && orbit.current) {
      const { yaw, pitch } = orbit.current;
      savedOrbit.current = { yaw, pitch };
    }
    const respawned = startAt !== lastSpawn.current || surfing !== lastSurf.current;
    lastSpawn.current = startAt;
    lastSurf.current = surfing;
    if (active !== camera && map && !respawned) return;
    if (active !== camera) {
      orbit.current = null;
      smoothedArm.current = null;
      opening.current.yaw = undefined;
      opening.current.pitch = undefined;
      return;
    }
    const { facing, velocity, position, focusHeight = exploreFocusHeight } = usePlayerStore.getState();
    const chaseYaw = facing + Math.PI + (surfing ? surfShoulder : 0);
    if (respawned) smoothedArm.current = null;
    if (!orbit.current || respawned) {
      const saved = returning ? savedOrbit.current : null;
      orbit.current = surfing ? createExploreOrbit(chaseYaw, surfPitch)
        : createExploreOrbit(saved?.yaw ?? opening.current.yaw ?? chaseYaw, saved?.pitch ?? opening.current.pitch);
      aim.set(position.x, position.y + focusHeight, position.z);
    }
    if (returning) savedOrbit.current = null;
    const angles = orbit.current;
    const orbitInput = input.current?.readOrbit();
    if (surfing) {
      angles.yaw += shortestYawDelta(angles.yaw, chaseYaw) * (1 - Math.exp(-12 * frameStep(delta)));
      angles.targetYaw = angles.yaw;
      angles.pitch = angles.targetPitch = surfPitch;
    } else if (orbitInput) {
      // Recentring during side steps or backing up would rotate the movement axis under the player.
      const forwardSpeed = -velocity.x * Math.sin(angles.yaw) - velocity.z * Math.cos(angles.yaw);
      const movingForward = forwardSpeed > Math.max(0.1, Math.hypot(velocity.x, velocity.z) * 0.5);
      stepExploreOrbit(angles, orbitInput, facing, movingForward, frameStep(delta), reducedMotion());
    }
    if (smoothedArm.current === null) camera.rotation.set(-angles.pitch, angles.yaw, 0, "YXZ");
  }, -4);

  useSceneFrame(({ camera: active }, delta) => {
    const angles = orbit.current;
    if (active !== camera || !angles) return;
    const { yaw } = angles;
    const { position, focusHeight = exploreFocusHeight, focusPitch } = usePlayerStore.getState();
    const world = useWorldStore.getState();
    const pitch = world.game === "surf" ? focusPitch ?? angles.pitch : angles.pitch;
    const room = world.interior && interior;
    const dt = frameStep(delta);
    anchor.set(position.x, position.y + focusHeight, position.z);
    const reduceMotion = reducedMotion();
    if (dt > 0) damp3(aim, anchor, reduceMotion ? 0.22 : 0.15, dt);
    focus.copy(aim);

    const distance = (room ? room.distances : exploreDistances)[world.exploreFar ? 1 : 0];
    const obstacles = room ? room.buildings : buildings;
    const minimumLength = room ? minimumRoomArm : minimumArm;
    const placed = placeExploreCamera(anchor, aim, yaw, pitch, distance, minimumLength, heightAt, obstacles);
    // A turn changes the movement axes, so it goes through the orbit once it has settled, never frame by frame.
    if (placed.turn && Math.abs(angles.targetYaw - yaw) < 0.05) angles.targetYaw = yaw + placed.turn;
    const lifted = placed.turn ? pitch : placed.pitch;
    // Rise quickly over an obstacle and settle back slowly, so the camera doesn't bob between tilts.
    if (smoothedArm.current === null || reduceMotion) tilt.current = lifted;
    else tilt.current += (lifted - tilt.current) * (1 - Math.exp(-(lifted > tilt.current ? 10 : 2.5) * dt));

    const arm = smoothedArm.current ?? distance;
    // Indoors, furniture cuts the arm often, so it eases back out slowly instead of pumping in and out.
    const nextArm = reduceMotion ? distance : arm + (distance - arm) * (1 - Math.exp(-(room ? 2 : 7) * dt));
    let next = clearExplorePosition(anchor, explorePosition(aim, yaw, tilt.current, nextArm), heightAt, obstacles);
    let length = anchor.distanceTo(next);
    // While easing up, an overhang can collapse the arm. Fall back to the clear position for this heading.
    if (length < minimumArm && !placed.turn) ({ position: next, length } = placed);
    smoothedArm.current = Math.min(nextArm, length);
    camera.position.copy(next);
    camera.lookAt(aim);
  }, -2);

  return null;
}
