import type { CameraMode } from "../state/settingsStore";

// Matches `dimetric.yawDeg` in world/engine/cameraPresets, which UI code can't import.
const dioramaYaw = 45;

/**
 * Degrees clockwise from screen up to north (−Z). A camera with yaw ψ looks along
 * (−sin ψ, −cos ψ), so north sits ψ clockwise of its forward direction.
 */
export function northTurn(cameraMode: CameraMode, view: number, heading: number) {
  return cameraMode === "explore" ? heading * 180 / Math.PI : dioramaYaw + 90 * view;
}

/** The angle equal to `target` (mod 360) that is closest to `current`, so the needle never turns the long way. */
export function nearestTurn(current: number, target: number) {
  return current + ((((target - current) % 360) + 540) % 360) - 180;
}
