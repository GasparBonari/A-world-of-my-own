"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import { Vector3 } from "three";
import { usePlayerStore } from "../../state/playerStore";
import { useWorldStore } from "../../state/worldStore";
import { dampPlayerFocus } from "./cameraFollow";
import { dimetric, shortestYawDelta, yawForView } from "./cameraPresets";

type CameraRigProps = {
  focus: Vector3;
  framingOffset: Vector3;
  panOffset: Vector3;
  reducedMotion: () => boolean;
};

const elevation = dimetric.elevationDeg * Math.PI / 180;
const distance = 33;
const spinDuration = 0.35;

export function CameraRig({ focus, framingOffset, panOffset, reducedMotion }: CameraRigProps) {
  const camera = useThree((state) => state.camera);
  const tracked = useMemo(() => new Vector3(), []);
  const framing = useMemo(() => new Vector3(), []);
  const panAtStart = useMemo(() => new Vector3(), []);
  const initialized = useRef(false);
  const spin = useRef({ view: 0, yaw: yawForView(0), start: yawForView(0), arc: 0, progress: 1 });

  useLayoutEffect(() => {
    Object.assign(camera.userData, { dioramaFraming: framing });
    return () => {
      Reflect.deleteProperty(camera.userData, "dioramaFraming");
      useWorldStore.setState({ rotating: false });
    };
  }, [camera, framing]);

  // Movement uses this frame's heading, including the first frame after a cut.
  useFrame((_, delta) => {
    const { view, rotating } = useWorldStore.getState();
    const turn = spin.current;
    if (initialized.current && view !== turn.view) {
      turn.start = turn.yaw;
      turn.arc = shortestYawDelta(turn.start, yawForView(view));
      panAtStart.multiplyScalar(1 - turn.progress).add(panOffset);
      turn.progress = 0;
      panOffset.set(0, 0, 0);
    }
    turn.view = view;
    turn.progress = reducedMotion() ? 1 : Math.min(1, turn.progress + delta / spinDuration);
    const t = turn.progress;
    const eased = t * t * (3 - 2 * t);
    turn.yaw = t === 1 ? yawForView(view) : turn.start + turn.arc * eased;
    camera.rotation.set(-elevation, turn.yaw, 0, "YXZ");
    if (rotating !== (t < 1)) useWorldStore.setState({ rotating: t < 1 });
  }, -4);

  // Follow the resolved position before the sun updates and the render camera snaps.
  useFrame((_, delta) => {
    const player = usePlayerStore.getState();
    if (initialized.current) {
      dampPlayerFocus(tracked, player, delta, reducedMotion());
    } else {
      tracked.copy(player.position);
      initialized.current = true;
    }
    const { progress } = spin.current;
    if (progress === 1) panAtStart.set(0, 0, 0);
    // The lens frames the cabin independently of the camera's orbit around the player.
    framing.copy(framingOffset).add(panOffset).addScaledVector(panAtStart, 1 - progress);
    focus.copy(tracked).add(framing);
    camera.position.set(0, 0, distance).applyQuaternion(camera.quaternion).add(tracked);
  }, -2);

  return null;
}
