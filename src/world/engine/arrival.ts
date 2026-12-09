import type { OverviewInset } from "../../state/worldStore";
import { overviewFrame } from "./cameraPresets";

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
