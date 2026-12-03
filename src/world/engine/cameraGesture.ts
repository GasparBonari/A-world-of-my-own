import { shortestYawDelta } from "./cameraPresets";

type Point = { x: number; y: number };

export function measureTouchPair(first: Point, second: Point) {
  const x = second.x - first.x;
  const y = second.y - first.y;
  return { angle: Math.atan2(y, x), span: Math.hypot(x, y) };
}

type TouchPair = ReturnType<typeof measureTouchPair>;

export function readExplorePinch(start: TouchPair, current: TouchPair) {
  if (start.span < 16 || current.span < 16) return null;
  const ratio = current.span / start.span;
  if (ratio >= 1.2) return 0;
  if (ratio <= 1 / 1.2) return -1;
  return null;
}

export function readCameraGesture(start: TouchPair, current: TouchPair) {
  if (start.span < 16 || current.span < 16) return null;
  const twist = shortestYawDelta(start.angle, current.angle) / (Math.PI / 7);
  const pinch = Math.log(current.span / start.span) / Math.log(1.2);
  if (Math.max(Math.abs(twist), Math.abs(pinch)) < 1) return null;
  return Math.abs(twist) >= Math.abs(pinch)
    ? { rotate: twist > 0 ? 1 : -1 } as const
    : { zoom: pinch > 0 ? 0 : -1 } as const;
}
