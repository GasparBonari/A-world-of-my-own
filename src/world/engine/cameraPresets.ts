export const dimetric = {
  id: "dimetric",
  yawDeg: 45,
  elevationDeg: 30,
  scaleBoost: 0,
} as const;

export function yawForView(view: number) {
  return (dimetric.yawDeg + 90 * view) * Math.PI / 180;
}

export function shortestYawDelta(from: number, to: number) {
  const delta = to - from;
  return Math.atan2(Math.sin(delta), Math.cos(delta));
}
