"use client";

import { useFrame, useThree, type RootState } from "@react-three/fiber";
import { damp3 } from "maath/easing";
import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { OrthographicCamera, PerspectiveCamera, Vector3, type Camera } from "three";
import { usePlayerStore } from "../../state/playerStore";
import { useWorldStore, type OverviewInset } from "../../state/worldStore";
import { arrivalPan, arrivalSeconds, fitOverview, geometricZoom, smootherstep } from "./arrival";
import { dampPlayerFocus, keepTrackedInFrame } from "./cameraFollow";
import { dimetric, dioramaFar, overviewAnchor, overviewDistance, overviewFar, shortestYawDelta, yawForView } from "./cameraPresets";
import { ExploreRig, type ExploreRigOptions } from "./ExploreRig";
import { selectWorldBuffer } from "./pixelMath";
import { qualityTiers, type QualityTier } from "./quality";

type CameraRigProps = {
  focus: Vector3;
  framingOffset: Vector3;
  interiorFocus?: Vector3;
  travelFocus?: RefObject<Vector3 | null>;
  panOffset: Vector3;
  overview?: { quality: QualityTier; scaleOverride?: number; preview?: boolean; flightPreview?: number };
  reducedMotion: () => boolean;
  explore: ExploreRigOptions & { far?: number };
};

const elevation = dimetric.elevationDeg * Math.PI / 180;
const spinDuration = 0.35;
const playDistance = 33;
// World units between the player and the frame edge when the room is wider than the screen.
const interiorEdgeMargin = 2;

function setFarPlane(camera: OrthographicCamera, far: number) {
  if (camera.far === far) return;
  camera.far = far;
  camera.updateProjectionMatrix();
}

type Viewport = Pick<RootState, "size" | "gl">;

function overviewAtScale(
  { size, gl }: Viewport, scale: number, inset: OverviewInset, frame?: readonly [number, number],
) {
  const bufferWidth = gl.domElement.width / scale;
  const bufferHeight = gl.domElement.height / scale;
  return fitOverview(bufferWidth, bufferHeight, {
    left: inset.left * bufferWidth / size.width,
    bottom: inset.bottom * bufferHeight / size.height,
    top: (inset.top ?? 0) * bufferHeight / size.height,
  }, frame);
}

export function setOverviewProjection(
  camera: OrthographicCamera, viewport: Viewport, quality: QualityTier,
  inset: OverviewInset, scaleOverride?: number, frame?: readonly [number, number],
) {
  const { width, height } = viewport.gl.domElement;
  const { targetArea, pixelSize } = qualityTiers[quality];
  const { scale } = selectWorldBuffer(width, height, targetArea, pixelSize, scaleOverride);
  const fit = overviewAtScale(viewport, scale, inset, frame);
  Object.assign(camera.userData, { pixelsPerUnit: fit.pixelsPerUnit, unsnapped: false });
  setFarPlane(camera, overviewFar);
  return fit;
}

export function CameraRig({ explore, ...diorama }: CameraRigProps) {
  const get = useThree((state) => state.get);
  const [orthographic] = useState(() => get().camera);
  const { far = 180, ...orbit } = explore;
  const perspective = useMemo(() => new PerspectiveCamera(50, 1, 0.3, far), [far]);
  const flight = useRef<number | null>(null);

  useFrame(({ camera, set }, delta) => {
    const world = useWorldStore.getState();
    if (world.arrival !== "flight") flight.current = null;
    else if (process.env.NODE_ENV === "development" && diorama.overview?.flightPreview !== undefined) {
      flight.current = diorama.overview.flightPreview;
    } else if (diorama.reducedMotion() || flight.current === 1) {
      // Hand over on the frame after the snapped diorama endpoint has rendered.
      world.land();
      flight.current = null;
    } else {
      flight.current = flight.current === null ? 0 : Math.min(1, flight.current + delta / arrivalSeconds);
    }
    const active = useWorldStore.getState().cameraMode === "explore" ? perspective : orthographic;
    if (camera !== active) set({ camera: active });
  }, -5);

  useLayoutEffect(() => () => get().set({ camera: orthographic }), [get, orthographic]);

  return (
    <>
      <DioramaRig {...diorama} camera={orthographic} flight={flight} />
      <ExploreRig {...orbit} camera={perspective} focus={diorama.focus} reducedMotion={diorama.reducedMotion} />
    </>
  );
}

function DioramaRig({ camera, focus, framingOffset, interiorFocus, travelFocus, panOffset, reducedMotion, overview, flight }:
  Omit<CameraRigProps, "explore"> & { camera: Camera; flight: RefObject<number | null> }) {
  const tracked = useMemo(() => new Vector3(), []);
  const framing = useMemo(() => new Vector3(), []);
  const panAtStart = useMemo(() => new Vector3(), []);
  const right = useMemo(() => new Vector3(), []);
  const up = useMemo(() => new Vector3(), []);
  const initialized = useRef(false);
  const settlingTravel = useRef(false);
  const spin = useRef({ view: 0, yaw: yawForView(0), start: yawForView(0), arc: 0, progress: 1 });
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    Object.assign(camera.userData, { dioramaFraming: framing });
    const unsubscribe = useWorldStore.subscribe((state, previous) => {
      if (state.overviewInset !== previous.overviewInset) invalidate();
    });
    return () => {
      unsubscribe();
      Reflect.deleteProperty(camera.userData, "dioramaFraming");
      Reflect.deleteProperty(camera.userData, "pixelsPerUnit");
      Reflect.deleteProperty(camera.userData, "unsnapped");
      useWorldStore.setState({ rotating: false });
    };
  }, [camera, framing, invalidate]);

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
  useFrame((state, delta) => {
    const { camera: active, frameloop, invalidate } = state;
    const world = useWorldStore.getState();
    const player = usePlayerStore.getState();
    const reduceMotion = reducedMotion();
    if (initialized.current) {
      dampPlayerFocus(tracked, player, delta, reduceMotion);
    } else {
      tracked.copy(player.position);
      initialized.current = true;
    }
    if (camera instanceof OrthographicCamera && overview) {
      const progress = flight.current;
      if (active === camera && progress !== null && progress < 1) {
        const { width, height } = state.gl.domElement;
        const { targetArea, pixelSize } = qualityTiers[overview.quality];
        const play = selectWorldBuffer(width, height, targetArea, pixelSize, overview.scaleOverride, 1);
        const start = overviewAtScale(state, play.scale, world.overviewInset);
        const zoom = smootherstep(progress);
        const pan = arrivalPan(progress);
        const distance = overviewDistance + (playDistance - overviewDistance) * zoom;
        Object.assign(camera.userData, { pixelsPerUnit: geometricZoom(start.pixelsPerUnit, play.pixelsPerUnit, zoom), unsnapped: true });
        setFarPlane(camera, overviewFar + (dioramaFar - overviewFar) * zoom);
        focus.set(...overviewAnchor).lerp(tracked, pan);
        camera.position.set(0, 0, distance).applyQuaternion(camera.quaternion).add(focus);
        framing.set(start.x, start.y, 0).applyQuaternion(camera.quaternion).lerp(framingOffset, pan);
        focus.addScaledVector(framingOffset, pan);
        return;
      }
      if (active === camera && (world.arrival === "overview" ||
        (process.env.NODE_ENV === "development" && overview.preview && progress === null))) {
        const fit = setOverviewProjection(camera, state, overview.quality, world.overviewInset, overview.scaleOverride);
        focus.set(...overviewAnchor);
        framing.set(fit.x, fit.y, 0).applyQuaternion(camera.quaternion);
        camera.position.set(0, 0, overviewDistance).applyQuaternion(camera.quaternion).add(focus);
        return;
      }
      if (camera.userData.pixelsPerUnit !== undefined) {
        setFarPlane(camera, dioramaFar);
        Reflect.deleteProperty(camera.userData, "pixelsPerUnit");
        Reflect.deleteProperty(camera.userData, "unsnapped");
      }
    }
    if (active !== camera) {
      settlingTravel.current = false;
      return;
    }
    const { progress } = spin.current;
    if (progress === 1) panAtStart.set(0, 0, 0);
    // The lens frames the cabin independently of the camera's orbit around the player.
    if (interiorFocus && world.interior) {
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
    camera.position.set(0, 0, playDistance).applyQuaternion(camera.quaternion).add(centre);
  }, -2);

  return null;
}
