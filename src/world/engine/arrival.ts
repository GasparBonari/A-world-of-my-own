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
