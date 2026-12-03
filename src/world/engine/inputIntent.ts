export const movementKeys = {
  left: ["a", "arrowleft"],
  right: ["d", "arrowright"],
  forward: ["w", "arrowup"],
  back: ["s", "arrowdown"],
} as const;

export type CameraForward = { x: number; z: number };
export type InputIntent = ReturnType<typeof mergeInput>;

type InputSources = {
  keys: ReadonlySet<string>;
  interact: boolean;
  cancel: boolean;
  touchMove: { x: number; y: number };
  touchRun: boolean;
  touchInteract: boolean;
};

export function mergeInput(sources: InputSources, cameraForward: CameraForward) {
  const held = (direction: keyof typeof movementKeys) =>
    movementKeys[direction].some((key) => sources.keys.has(key));
  const right = Number(held("right")) - Number(held("left")) + sources.touchMove.x;
  const forward = Number(held("forward")) - Number(held("back")) + sources.touchMove.y;
  const divisor = Math.max(1, Math.hypot(right, forward));
  const length = Math.hypot(cameraForward.x, cameraForward.z);
  const facingX = length > 0 ? cameraForward.x / length : 0;
  const facingZ = length > 0 ? cameraForward.z / length : -1;

  return {
    move: {
      x: (facingX * forward - facingZ * right) / divisor,
      z: (facingZ * forward + facingX * right) / divisor,
    },
    run: sources.keys.has("shift") || sources.touchRun,
    interact: sources.interact || sources.touchInteract,
    cancel: sources.cancel,
  };
}
