"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { damp3 } from "maath/easing";
import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { OrthographicCamera, PerspectiveCamera, Vector3, type Camera } from "three";
import { usePlayerStore } from "../../state/playerStore";
import { useWorldStore } from "../../state/worldStore";
import { dampPlayerFocus, keepTrackedInFrame } from "./cameraFollow";
import { dimetric, shortestYawDelta, yawForView } from "./cameraPresets";
import { ExploreRig, type ExploreRigOptions } from "./ExploreRig";

type CameraRigProps = {
  focus: Vector3;
  framingOffset: Vector3;
  interiorFocus?: Vector3;
  travelFocus?: RefObject<Vector3 | null>;
  panOffset: Vector3;
  distance?: number;
  reducedMotion: () => boolean;
  explore: ExploreRigOptions & { far?: number };
};

const elevation = dimetric.elevationDeg * Math.PI / 180;
const spinDuration = 0.35;
// World units between the player and the frame edge when the room is wider than the screen.
const interiorEdgeMargin = 2;

export function CameraRig({ explore, ...diorama }: CameraRigProps) {
  const get = useThree((state) => state.get);
  const [orthographic] = useState(() => get().camera);
  const { far = 180, ...orbit } = explore;
  const perspective = useMemo(() => new PerspectiveCamera(50, 1, 0.3, far), [far]);

  useFrame(({ camera, set }) => {
    const active = useWorldStore.getState().cameraMode === "explore" ? perspective : orthographic;
    if (camera !== active) set({ camera: active });
  }, -5);

  useLayoutEffect(() => () => get().set({ camera: orthographic }), [get, orthographic]);

  return (
    <>
      <DioramaRig {...diorama} camera={orthographic} />
      <ExploreRig {...orbit} camera={perspective} focus={diorama.focus} reducedMotion={diorama.reducedMotion} />
    </>
  );
}

function DioramaRig({ camera, focus, framingOffset, interiorFocus, travelFocus, panOffset, reducedMotion, distance = 33 }:
  Omit<CameraRigProps, "explore"> & { camera: Camera }) {
  const tracked = useMemo(() => new Vector3(), []);
  const framing = useMemo(() => new Vector3(), []);
  const panAtStart = useMemo(() => new Vector3(), []);
  const right = useMemo(() => new Vector3(), []);
  const up = useMemo(() => new Vector3(), []);
  const initialized = useRef(false);
  const settlingTravel = useRef(false);
  const spin = useRef({ view: 0, yaw: yawForView(0), start: yawForView(0), arc: 0, progress: 1 });

  useLayoutEffect(() => {
    Object.assign(camera.userData, { dioramaFraming: framing });
    return () => {
      Reflect.deleteProperty(camera.userData, "dioramaFraming");
      useWorldStore.setState({ rotating: false });
    };
  }, [camera, framing]);

  // Movement uses this frame's heading, including the first frame after a cut.
  useFrame(({ camera: active, frameloop, invalidate }, delta) => {
    if (active !== camera) return;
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
    turn.progress = reducedMotion() ? 1 : Math.min(1, turn.progress + Math.min(delta, 0.1) / spinDuration);
    const t = turn.progress;
    const eased = t * t * (3 - 2 * t);
    turn.yaw = t === 1 ? yawForView(view) : turn.start + turn.arc * eased;
    camera.rotation.set(-elevation, turn.yaw, 0, "YXZ");
    if (rotating !== (t < 1)) useWorldStore.setState({ rotating: t < 1 });
    if (t < 1 && frameloop === "demand" && !document.hidden) invalidate();
  }, -4);

  // Follow the resolved position before the sun updates and the render camera snaps.
  useFrame(({ camera: active, frameloop, invalidate }, delta) => {
    const player = usePlayerStore.getState();
    const reduceMotion = reducedMotion();
    if (initialized.current) {
      dampPlayerFocus(tracked, player, delta, reduceMotion);
    } else {
      tracked.copy(player.position);
      initialized.current = true;
    }
    if (active !== camera) {
      settlingTravel.current = false;
      return;
    }
    const { progress } = spin.current;
    if (progress === 1) panAtStart.set(0, 0, 0);
    // The lens frames the cabin independently of the camera's orbit around the player.
    if (interiorFocus && useWorldStore.getState().interior) {
      framing.copy(interiorFocus).sub(tracked);
      // A narrow screen can't fit the whole room, so keep the player in view instead.
      if (camera instanceof OrthographicCamera) {
        keepTrackedInFrame(
          framing, right.set(1, 0, 0).applyQuaternion(camera.quaternion), up.set(0, 1, 0).applyQuaternion(camera.quaternion),
          (camera.right - camera.left) / (2 * camera.zoom), (camera.top - camera.bottom) / (2 * camera.zoom),
          interiorEdgeMargin,
        );
      }
    } else framing.copy(framingOffset).add(panOffset).addScaledVector(panAtStart, 1 - progress);
    const destination = travelFocus?.current;
    let centre = tracked;
    if (destination || settlingTravel.current) {
      // Move the camera itself so a teleported player can't push the flight outside its clip planes.
      const target = destination ?? framing.add(tracked);
      settlingTravel.current = !reduceMotion && damp3(focus, target, 0.35, Math.min(delta, 0.1));
      if (settlingTravel.current && frameloop === "demand" && !document.hidden) invalidate();
      if (reduceMotion) focus.copy(target);
      if (destination) settlingTravel.current = true;
      framing.set(0, 0, 0);
      centre = focus;
    } else focus.copy(tracked).add(framing);
    camera.position.set(0, 0, distance).applyQuaternion(camera.quaternion).add(centre);
  }, -2);

  return null;
}
