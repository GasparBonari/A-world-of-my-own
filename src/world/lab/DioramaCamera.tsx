"use client";

import { useThree } from "@react-three/fiber";
import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { Box3, Mesh, PerspectiveCamera, Ray, Vector3, type Object3D } from "three";
import { dimetric } from "../engine/cameraPresets";
import { LabCameraPan } from "./LabCameraPan";
import { dioramaHeight } from "./dioramaTerrain";

const degrees = Math.PI / 180;
const overviewAnchor = new Vector3(0.98, 3.4, -0.38);
const orbitDistance = 8.6;

type DioramaCameraProps = {
  cabin: Object3D;
  character: readonly [x: number, z: number];
  focus: Vector3;
  view: number;
  keyboardPan: boolean;
  reducedMotion: () => boolean;
};

export function DioramaCamera({ cabin, character, focus, view, keyboardPan, reducedMotion }: DioramaCameraProps) {
  const camera = useThree((state) => state.camera);
  const perspective = camera instanceof PerspectiveCamera;
  const target = useMemo(() => new Vector3(character[0], dioramaHeight(...character) + 1.36, character[1]), [character]);
  const angles = useRef({ yaw: 0, pitch: 0 });
  const orbit = useMemo(() => {
    const cabinBounds: Box3[] = [];
    cabin.traverse((node) => {
      if (node instanceof Mesh) cabinBounds.push(new Box3().setFromObject(node).expandByScalar(0.3));
    });
    return { direction: new Vector3(), hit: new Vector3(), ray: new Ray(), cabinBounds };
  }, [cabin]);

  const updateOrbit = useCallback((x: number, y: number) => {
    const yaw = angles.current.yaw + x * 0.33;
    const pitch = Math.min(42 * degrees, Math.max(5 * degrees, angles.current.pitch + y * 0.30));
    angles.current = { yaw, pitch };
    orbit.direction.set(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    );
    // Keep the debug orbit outside the cabin even when turning toward the door.
    orbit.ray.set(target, orbit.direction);
    let distance = orbitDistance;
    for (const bounds of orbit.cabinBounds) {
      const hit = orbit.ray.intersectBox(bounds, orbit.hit);
      if (hit) distance = Math.min(distance, hit.distanceTo(target));
    }
    camera.position.copy(target).addScaledVector(orbit.direction, distance);
    const minimumHeight = dioramaHeight(camera.position.x, camera.position.z) + 0.5;
    camera.position.setY(Math.max(camera.position.y, minimumHeight));
    camera.lookAt(target);
  }, [camera, orbit, target]);

  useLayoutEffect(() => {
    if (perspective) {
      angles.current = { yaw: (26 + 90 * view) * degrees, pitch: 13 * degrees };
      updateOrbit(0, 0);
      return;
    }

    const yaw = (dimetric.yawDeg + 90 * view) * degrees;
    const elevation = dimetric.elevationDeg * degrees;
    const distance = 33;
    focus.copy(overviewAnchor);
    camera.position.set(
      distance * Math.cos(elevation) * Math.sin(yaw),
      distance * Math.sin(elevation),
      distance * Math.cos(elevation) * Math.cos(yaw),
    ).add(focus);
    camera.lookAt(focus);
  }, [camera, focus, perspective, updateOrbit, view]);

  return (
    <LabCameraPan
      focus={focus}
      anchor={perspective ? target : overviewAnchor}
      orbit={perspective ? updateOrbit : undefined}
      keyboard={keyboardPan}
      reducedMotion={reducedMotion}
    />
  );
}
