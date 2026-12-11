"use client";

import { useThree, type RootState } from "@react-three/fiber";
import { damp3 } from "maath/easing";
import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { OrthographicCamera, PerspectiveCamera, Vector3, type Camera } from "three";
import { usePlayerStore } from "../../state/playerStore";
import { useSettingsStore } from "../../state/settingsStore";
import { useWorldStore, type OverviewInset } from "../../state/worldStore";
import {
  arrivalLegs, arrivalSeconds, arrivalSplit, descentLens, exploreArrivalSeconds, exploreFov, exploreFrameHeight, fitOverview,
  geometricZoom, smootherstep,
} from "./arrival";
import { dampPlayerFocus, keepTrackedInFrame } from "./cameraFollow";
import { dimetric, dioramaFar, overviewAnchor, overviewDistance, overviewFar, shortestYawDelta, yawForView } from "./cameraPresets";
import { exploreDistances } from "./exploreCamera";
import { ExploreRig, type ExploreRigOptions } from "./ExploreRig";
import { selectWorldBuffer } from "./pixelMath";
import { qualityTiers, type QualityTier } from "./quality";
import { useSceneFrame } from "./stage";

type CameraRigProps = {
  focus: Vector3;
  framingOffset: Vector3;
  interiorFocus?: Vector3;
  interiorFitWidth?: number;
  travelFocus?: RefObject<Vector3 | null>;
  panOffset: Vector3;
  overview?: { quality: QualityTier; scaleOverride?: number; preview?: boolean; flightPreview?: number };
  reducedMotion: () => boolean;
  explore: ExploreRigOptions & { far?: number };
};

const elevation = dimetric.elevationDeg * Math.PI / 180;
const spinDuration = 0.35;
const playDistance = 33;
// Fog starts this much further out at the top of the descent, where the diorama frame has none.
const descentFogPush = 300;

/** The flight's legs this frame (null when not flying), and the diorama frame height the descent starts from. */
type Legs = ReturnType<typeof arrivalLegs> & { play: ReturnType<typeof selectWorldBuffer>; playHeight: number };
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
  const perspective = useMemo(() => new PerspectiveCamera(exploreFov, 1, 0.3, far), [far]);
  const flight = useRef<number | null>(null);
  const legs = useRef<Legs | null>(null);

  useSceneFrame((state, delta) => {
    const { camera, set } = state;
    let world = useWorldStore.getState();
    const rising = world.map === "up";
    const toExplore = (world.map ? world.cameraMode : useSettingsStore.getState().preferredCamera) === "explore";
    if (world.arrival !== "flight" && !rising && world.map !== "down") flight.current = null;
    else if (process.env.NODE_ENV === "development" && diorama.overview?.flightPreview !== undefined) {
      flight.current = diorama.overview.flightPreview;
    } else if (diorama.reducedMotion() || flight.current === (rising ? 0 : 1)) {
      // Draw the endpoint before handing off to gameplay or revealing the map pins.
      if (world.map) useWorldStore.setState({ map: rising ? "open" : null });
      else world.land();
      world = useWorldStore.getState();
      flight.current = null;
    } else {
      const step = delta / (toExplore ? exploreArrivalSeconds : arrivalSeconds);
      flight.current = flight.current === null ? Number(rising)
        : rising ? Math.max(0, flight.current - step) : Math.min(1, flight.current + step);
    }
    const overview = diorama.overview;
    if (flight.current !== null && overview) {
      const { width, height } = state.gl.domElement;
      const { targetArea, pixelSize } = qualityTiers[overview.quality];
      const wide = world.map && !toExplore && world.zoomAvailable && world.zoom === -1;
      const room = world.map && !toExplore && world.interior;
      const play = selectWorldBuffer(width, height, targetArea, pixelSize, overview.scaleOverride, wide ? 0 : 1,
        room ? { scaleBoost: 1, fitWidth: diorama.interiorFitWidth } : undefined);
      const playHeight = play.height / play.pixelsPerUnit;
      const split = toExplore ? arrivalSplit(
        overviewAtScale(state, play.scale, world.overviewInset).pixelsPerUnit, play.pixelsPerUnit, playHeight,
        exploreFrameHeight(exploreDistances[world.exploreFar ? 1 : 0]),
      ) : null;
      legs.current = { ...arrivalLegs(flight.current, split), play, playHeight };
    } else legs.current = null;
    const descending = (legs.current?.descent ?? null) !== null;
    if (!descending && perspective.userData.fogOffset !== undefined) {
      Reflect.deleteProperty(perspective.userData, "fogOffset");
      Object.assign(perspective, { fov: exploreFov, near: 0.3, far });
      perspective.updateProjectionMatrix();
    }
    const active = descending || (!world.map && world.cameraMode === "explore") ? perspective : orthographic;
    if (camera !== active) set({ camera: active });
  }, -5);

  useLayoutEffect(() => () => get().set({ camera: orthographic }), [get, orthographic]);

  return (
    <>
      <DioramaRig {...diorama} camera={orthographic} legs={legs} />
      <ExploreRig {...orbit} camera={perspective} focus={diorama.focus} reducedMotion={diorama.reducedMotion} />
      <DescentRig camera={perspective} focus={diorama.focus} framingOffset={diorama.framingOffset} legs={legs} far={far} />
    </>
  );
}

/**
 * Overrides the Explore camera during the descent. It starts as a near-orthographic telephoto on the
 * diorama frame and dollies in while widening, onto the pose ExploreRig computed this frame, so the
 * last descent frame is the first Explore frame.
 */
function DescentRig({ camera, focus, framingOffset, legs, far }: {
  camera: PerspectiveCamera; focus: Vector3; framingOffset: Vector3; legs: RefObject<Legs | null>; far: number;
}) {
  const look = useMemo(() => new Vector3(), []);
  const arm = useMemo(() => new Vector3(), []);

  useSceneFrame(({ camera: active }) => {
    const leg = legs.current;
    if (!leg || leg.descent === null || active !== camera) return;
    // ExploreRig has just aimed the camera at the focus.
    arm.copy(camera.position).sub(focus);
    const distance = arm.length();
    const endYaw = Math.atan2(arm.x, arm.z);
    const endPitch = Math.asin(arm.y / distance);
    const turn = smootherstep(leg.descent);
    const { position } = usePlayerStore.getState();
    look.set(position.x, position.y, position.z).add(framingOffset).lerp(focus, turn);
    const lens = descentLens(leg.descent, turn, leg.playHeight, distance);
    const startYaw = yawForView(useWorldStore.getState().view);
    const yaw = startYaw + shortestYawDelta(startYaw, endYaw) * turn;
    const pitch = elevation + (endPitch - elevation) * turn;
    camera.rotation.set(-pitch, yaw, 0, "YXZ");
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(lens.distance).add(look);
    // Clip like the diorama camera at the start, and like Explore at the end.
    Object.assign(camera, { fov: lens.fov, near: Math.max(0.3, lens.distance - playDistance), far: far + lens.distance - distance });
    camera.updateProjectionMatrix();
    Object.assign(camera.userData, { fogOffset: lens.distance - distance + (1 - turn) * descentFogPush });
    focus.copy(look);
  }, -1.5);

  return null;
}

function DioramaRig({ camera, focus, framingOffset, interiorFocus, travelFocus, panOffset, reducedMotion, overview, legs }:
  Omit<CameraRigProps, "explore"> & { camera: Camera; legs: RefObject<Legs | null> }) {
  const tracked = useMemo(() => new Vector3(), []);
  const framing = useMemo(() => new Vector3(), []);
  const panAtStart = useMemo(() => new Vector3(), []);
  const right = useMemo(() => new Vector3(), []);
  const up = useMemo(() => new Vector3(), []);
  const initialized = useRef(false);
  const lastSpawn = useRef(useWorldStore.getState().startAt);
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
  useSceneFrame(({ camera: active, frameloop, invalidate }, delta) => {
    if (active !== camera) return;
    const { view, rotating, map } = useWorldStore.getState();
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
    const mapYaw = map ? shortestYawDelta(turn.yaw, yawForView(0)) * (1 - (legs.current?.zoom ?? 0)) : 0;
    camera.rotation.set(-elevation, turn.yaw + mapYaw, 0, "YXZ");
    if (rotating !== (t < 1)) useWorldStore.setState({ rotating: t < 1 });
    if (t < 1 && frameloop === "demand" && !document.hidden) invalidate();
  }, -4);

  // Follow the resolved position before the sun updates and the render camera snaps.
  useSceneFrame((state, delta) => {
    const { camera: active, frameloop, invalidate } = state;
    const world = useWorldStore.getState();
    const player = usePlayerStore.getState();
    const reduceMotion = reducedMotion();
    if (initialized.current && lastSpawn.current === world.startAt) {
      dampPlayerFocus(tracked, player, delta, reduceMotion);
    } else {
      tracked.copy(player.position);
      initialized.current = true;
      lastSpawn.current = world.startAt;
    }
    const leg = legs.current;
    if (interiorFocus && world.interior) {
      framing.copy(interiorFocus).sub(tracked);
      // A narrow screen can't fit the whole room, so keep the player in view instead.
      if (camera instanceof OrthographicCamera) {
        keepTrackedInFrame(
          framing, right.set(1, 0, 0).applyQuaternion(camera.quaternion), up.set(0, 1, 0).applyQuaternion(camera.quaternion),
          leg ? leg.play.width / (2 * leg.play.pixelsPerUnit) : (camera.right - camera.left) / (2 * camera.zoom),
          leg ? leg.playHeight / 2 : (camera.top - camera.bottom) / (2 * camera.zoom),
          interiorEdgeMargin,
        );
      }
    } else framing.copy(framingOffset).add(panOffset).addScaledVector(panAtStart, 1 - spin.current.progress);
    if (camera instanceof OrthographicCamera && overview) {
      if (active === camera && leg && leg.zoom < 1) {
        const { play } = leg;
        const start = overviewAtScale(state, play.scale, world.overviewInset);
        const { zoom, pan } = leg;
        const distance = overviewDistance + (playDistance - overviewDistance) * zoom;
        Object.assign(camera.userData, { pixelsPerUnit: geometricZoom(start.pixelsPerUnit, play.pixelsPerUnit, zoom), unsnapped: true });
        setFarPlane(camera, overviewFar + (dioramaFar - overviewFar) * zoom);
        focus.set(...overviewAnchor).lerp(tracked, pan);
        camera.position.set(0, 0, distance).applyQuaternion(camera.quaternion).add(focus);
        focus.addScaledVector(framing, pan);
        framing.multiplyScalar(pan).addScaledVector(up.set(start.x, start.y, 0).applyQuaternion(camera.quaternion), 1 - pan);
        return;
      }
      if (active === camera && (world.arrival === "overview" || world.map === "open" ||
        (process.env.NODE_ENV === "development" && overview.preview && leg === null))) {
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
    if (spin.current.progress === 1) panAtStart.set(0, 0, 0);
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
