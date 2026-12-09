import type { Camera } from "three";
import type { OverviewInset } from "../../state/worldStore";
import { overviewFrame } from "./cameraPresets";

export const arrivalSeconds = 2;

export function smootherstep(progress: number) {
  return progress ** 3 * (progress * (6 * progress - 15) + 10);
}

export function geometricZoom(start: number, end: number, eased: number) {
  return start * (end / start) ** eased;
}

export function arrivalPan(progress: number) {
  return smootherstep(Math.min(1, progress / 0.7));
}

/** Fit a camera-space frame to the drawable buffer. The inset is in buffer pixels. */
export function fitOverview(
  width: number, height: number, inset: OverviewInset, frame: readonly [number, number] = overviewFrame,
) {
  const left = Math.max(0, Math.min(inset.left, width - 1));
  const bottom = Math.max(0, Math.min(inset.bottom, height - 1));
  const top = Math.max(0, Math.min(inset.top ?? 0, height - bottom - 1));
  const pixelsPerUnit = Math.min((width - left) / frame[0], (height - bottom - top) / frame[1]);
  // The lens moves in the opposite direction to the island's shift on screen.
  return { pixelsPerUnit, x: -left / (2 * pixelsPerUnit), y: (top - bottom) / (2 * pixelsPerUnit) };
}

/** How much further out fog and scatter culling start, while the arrival descent holds the camera far back. */
export function fogOffset(camera: Camera) {
  const offset: unknown = camera.userData.fogOffset;
  return typeof offset === "number" ? offset : 0;
}

/** With Explore saved the flight runs longer, so its zoom carries on into the third-person descent. */
export const exploreArrivalSeconds = 3;
export const exploreFov = 50;
// The perspective lens starts this narrow, so its first frame matches the orthographic one.
const descentStartFov = 0.5;
const halfTan = (fov: number) => Math.tan(fov * Math.PI / 360);

/** The height of the camera-space frame at the Explore focus. */
export function exploreFrameHeight(distance: number) {
  return 2 * distance * halfTan(exploreFov);
}

/**
 * Where eased progress leaves the orthographic zoom for the perspective descent: the point where
 * both legs change the frame size at the same geometric rate, so the move doesn't stop at the handoff.
 */
export function arrivalSplit(ppuStart: number, ppuPlay: number, playHeight: number, exploreHeight: number) {
  const zoom = Math.log(ppuPlay / ppuStart);
  const descent = Math.log(playHeight / exploreHeight);
  const split = zoom / (zoom + Math.max(descent, 1e-3));
  return Math.min(0.85, Math.max(0.4, Number.isFinite(split) ? split : 0.6));
}

/** One flight: the orthographic zoom and pan, then the descent from the diorama frame to Explore. */
export function arrivalLegs(progress: number, split: number | null) {
  const eased = smootherstep(progress);
  if (split === null) return { zoom: eased, pan: arrivalPan(progress), descent: null };
  if (eased < split) return { zoom: eased / split, pan: arrivalPan(eased / split), descent: null };
  return { zoom: 1, pan: 1, descent: (eased - split) / (1 - split) };
}

/**
 * The descent lens: the frame height at the focus shrinks geometrically, keeping the zoom's rate, while
 * the field of view widens (eased from rest by `turn`) and the camera dollies in to keep that height.
 */
export function descentLens(descent: number, turn: number, playHeight: number, exploreDistance: number) {
  const tangent = halfTan(descentStartFov) * (halfTan(exploreFov) / halfTan(descentStartFov)) ** turn;
  const height = geometricZoom(playHeight, exploreFrameHeight(exploreDistance), descent);
  return { fov: Math.atan(tangent) * 360 / Math.PI, distance: height / (2 * tangent), height };
}
