"use client";

import { useThree } from "@react-three/fiber";
import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { Box3, Mesh, PerspectiveCamera, Ray, Vector3, type Object3D } from "three";
import { CameraRig } from "../engine/CameraRig";
import { LabCameraPan } from "./LabCameraPan";
import { playerSpawn } from "./dioramaLayout";
import { dioramaHeight } from "./dioramaTerrain";

const degrees = Math.PI / 180;
const overviewAnchor = new Vector3(0.98, 3.4, -0.38);
const orbitDistance = 8.6;

type DioramaCameraProps = {
  cabin: Object3D;
  focus: Vector3;
  view: number;
  reducedMotion: () => boolean;
};

export function DioramaCamera({ cabin, focus, view, reducedMotion }: DioramaCameraProps) {
  const camera = useThree((state) => state.camera);
  return camera instanceof PerspectiveCamera
    ? <DioramaOrbit cabin={cabin} focus={focus} view={view} reducedMotion={reducedMotion} />
    : <DioramaFollow focus={focus} view={view} reducedMotion={reducedMotion} />;
}

function DioramaFollow({ focus, view, reducedMotion }: Omit<DioramaCameraProps, "cabin">) {
  const camera = useThree((state) => state.camera);
  const framingOffset = useMemo(() => new Vector3(), []);
  const panStep = useMemo(() => new Vector3(), []);
  useLayoutEffect(() => {
    framingOffset.copy(overviewAnchor).sub(playerSpawn.position);
  }, [framingOffset, view]);

  const pan = useCallback((x: number, y: number) => {
    framingOffset.add(panStep.set(x, y, 0).applyQuaternion(camera.quaternion));
  }, [camera, framingOffset, panStep]);

  return (
    <>
      <CameraRig focus={focus} framingOffset={framingOffset} view={view} reducedMotion={reducedMotion} />
      <LabCameraPan onPan={pan} keyboard={false} reducedMotion={reducedMotion} />
    </>
  );
}

function DioramaOrbit({ cabin, focus, view, reducedMotion }: DioramaCameraProps) {
  const camera = useThree((state) => state.camera);
  const target = useMemo(() => {
    const { x, y, z } = playerSpawn.position;
    return new Vector3(x, y + 1.36, z);
  }, []);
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
    angles.current = { yaw: (26 + 90 * view) * degrees, pitch: 13 * degrees };
    updateOrbit(0, 0);
  }, [updateOrbit, view]);

  return (
    <LabCameraPan
      focus={focus}
      anchor={target}
      onPan={updateOrbit}
      keyboard={false}
      reducedMotion={reducedMotion}
    />
  );
}
