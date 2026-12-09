export type Rect = { left: number; top: number; right: number; bottom: number };
export type MarkerPlacement = { x: number; y: number; angle: number; inside: boolean };

/**
 * Places a marker for a projected point, in pixels. Inside `bounds` it stays put.
 * Otherwise it slides along the ray from the view centre to the point until it meets
 * the edge of `bounds`, and `angle` (radians, clockwise from screen right) points at it.
 * A point behind a perspective camera projects mirrored through the centre. It is flipped back
 * sideways and goes on the bottom edge, pointing down: the way back, behind the player.
 */
export function placeMarker(
  x: number, y: number, behind: boolean, centre: { x: number; y: number }, bounds: Rect,
): MarkerPlacement {
  if (behind) {
    const side = Math.min(bounds.right, Math.max(bounds.left, 2 * centre.x - x));
    return { x: side, y: bounds.bottom, angle: Math.atan2(bounds.bottom - centre.y, side - centre.x), inside: false };
  }
  const dx = x - centre.x;
  const dy = y - centre.y;
  const angle = Math.atan2(dy, dx);
  if (x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom) {
    return { x, y, angle, inside: true };
  }
  const reach = (delta: number, low: number, high: number, from: number) =>
    delta > 0 ? (high - from) / delta : delta < 0 ? (low - from) / delta : Infinity;
  const scale = Math.max(0, Math.min(reach(dx, bounds.left, bounds.right, centre.x), reach(dy, bounds.top, bounds.bottom, centre.y)));
  return { x: centre.x + dx * scale, y: centre.y + dy * scale, angle, inside: false };
}
