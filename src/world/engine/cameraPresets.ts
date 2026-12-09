export const dimetric = {
  id: "dimetric",
  yawDeg: 45,
  elevationDeg: 30,
  scaleBoost: 0,
} as const;

export const overviewFrame = [365, 205] as const;
export const overviewAnchor = [0, 12, 0] as const;
export const overviewDistance = 350;
export const dioramaFar = 100;
export const overviewFar = 800;

export function yawForView(view: number) {
  return (dimetric.yawDeg + 90 * view) * Math.PI / 180;
}

export function shortestYawDelta(from: number, to: number) {
  const delta = to - from;
  return Math.atan2(Math.sin(delta), Math.cos(delta));
}
