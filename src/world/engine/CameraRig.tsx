"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Vector3 } from "three";
import { usePlayerStore } from "../../state/playerStore";
import { dampPlayerFocus } from "./cameraFollow";
import { dimetric } from "./cameraPresets";

type CameraRigProps = {
  focus: Vector3;
  framingOffset: Vector3;
  view: number;
  reducedMotion: () => boolean;
};

const degrees = Math.PI / 180;
const distance = 33;

export function CameraRig({ focus, framingOffset, view, reducedMotion }: CameraRigProps) {
  const camera = useThree((state) => state.camera);
  const tracked = useMemo(() => new Vector3(), []);
  const initialized = useRef(false);
  const offset = useMemo(() => {
    const yaw = (dimetric.yawDeg + 90 * view) * degrees;
    const elevation = dimetric.elevationDeg * degrees;
    return new Vector3(
      distance * Math.cos(elevation) * Math.sin(yaw),
      distance * Math.sin(elevation),
      distance * Math.cos(elevation) * Math.cos(yaw),
    );
  }, [view]);

  useLayoutEffect(() => {
    camera.position.copy(focus).add(offset);
    camera.lookAt(focus);
  }, [camera, focus, offset]);

  // Follow the resolved player position before the sun updates and the pipeline snaps the render camera.
  useFrame((_, delta) => {
    const player = usePlayerStore.getState();
    if (initialized.current) {
      dampPlayerFocus(tracked, player, delta, reducedMotion());
    } else {
      tracked.copy(player.position);
      initialized.current = true;
    }
    focus.copy(tracked).add(framingOffset);
    camera.position.copy(focus).add(offset);
  }, -2);

  return null;
}
