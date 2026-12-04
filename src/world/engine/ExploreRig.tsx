"use client";

import { useFrame } from "@react-three/fiber";
import { damp3 } from "maath/easing";
import { useMemo, useRef, type RefObject } from "react";
import { Vector3, type PerspectiveCamera } from "three";
import { usePlayerStore } from "../../state/playerStore";
import { useWorldStore } from "../../state/worldStore";
import {
  clearExplorePosition, createExploreOrbit, exploreDistances, exploreFocusHeight, explorePosition,
  stepExploreOrbit, type CameraBounds,
} from "./exploreCamera";
import type { WorldInput } from "./input";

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
const escapeTurns = [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, Math.PI];
const frameStep = (delta: number) => Math.max(0, Math.min(delta, 0.05));

export function ExploreRig({ camera, focus, buildings, interior, heightAt, input, initialYaw, initialPitch, reducedMotion }:
  ExploreRigOptions & { camera: PerspectiveCamera; focus: Vector3; reducedMotion: () => boolean }) {
  const aim = useMemo(() => new Vector3(), []);
  const anchor = useMemo(() => new Vector3(), []);
  const smoothedArm = useRef<number | null>(null);
  const orbit = useRef<ReturnType<typeof createExploreOrbit> | null>(null);
  const opening = useRef({ yaw: initialYaw, pitch: initialPitch });

  useFrame(({ camera: active }, delta) => {
    if (active !== camera) {
      orbit.current = null;
      smoothedArm.current = null;
      opening.current.yaw = undefined;
      opening.current.pitch = undefined;
      return;
    }
    const { facing, velocity, position } = usePlayerStore.getState();
    if (!orbit.current) {
      orbit.current = createExploreOrbit(opening.current.yaw ?? facing + Math.PI, opening.current.pitch);
      aim.set(position.x, position.y + exploreFocusHeight, position.z);
    }
    const angles = orbit.current;
    const orbitInput = input.current?.readOrbit();
    if (orbitInput) {
      // Recentring during side steps or backing up would rotate the movement axis under the player.
      const forwardSpeed = -velocity.x * Math.sin(angles.yaw) - velocity.z * Math.cos(angles.yaw);
      const movingForward = forwardSpeed > Math.max(0.1, Math.hypot(velocity.x, velocity.z) * 0.5);
      stepExploreOrbit(angles, orbitInput, facing, movingForward, frameStep(delta), reducedMotion());
    }
    if (smoothedArm.current === null) camera.rotation.set(-angles.pitch, angles.yaw, 0, "YXZ");
  }, -4);

  useFrame(({ camera: active }, delta) => {
    const angles = orbit.current;
    if (active !== camera || !angles) return;
    const { yaw, pitch } = angles;
    const { position } = usePlayerStore.getState();
    const world = useWorldStore.getState();
    const room = world.interior && interior;
    const dt = frameStep(delta);
    anchor.set(position.x, position.y + exploreFocusHeight, position.z);
    const reduceMotion = reducedMotion();
    if (dt > 0) damp3(aim, anchor, reduceMotion ? 0.22 : 0.15, dt);
    focus.copy(aim);

    const distance = (room ? room.distances : exploreDistances)[world.exploreFar ? 1 : 0];
    const obstacles = room ? room.buildings : buildings;
    const arm = smoothedArm.current ?? distance;
    const nextArm = reduceMotion ? distance : arm + (distance - arm) * (1 - Math.exp(-7 * dt));
    const candidate = (angle: number, tilt: number, length: number) =>
      clearExplorePosition(anchor, explorePosition(aim, angle, tilt, length), heightAt, obstacles);
    let next = candidate(yaw, pitch, nextArm);
    let length = anchor.distanceTo(next);

    const minimumLength = room ? minimumRoomArm : minimumArm;
    if (length < minimumLength) {
      // A doorway or a corner can close the usual arm. Look for room around the player.
      const raisedPitch = Math.max(pitch, room ? Math.PI / 4 : Math.PI / 6);
      for (const turn of escapeTurns) {
        const alternate = candidate(yaw + turn, raisedPitch, distance);
        const clearance = anchor.distanceTo(alternate);
        if (clearance <= length) continue;
        next = alternate;
        length = clearance;
        if (length >= minimumLength) break;
      }
    }
    smoothedArm.current = Math.min(nextArm, length);
    camera.position.copy(next);
    camera.lookAt(aim);
  }, -2);

  return null;
}
