export const kickerSizes = {
  kicker: { height: 1, length: 4.8, width: 3 },
  kicker_big: { height: 1.6, length: 7.2, width: 4 },
} as const;

export const kickerLipIndex = 5;
export const kickerDeckEnd = 0.74;

/** Local [Z, Y], from the uphill foot toward the downhill foot. */
export function kickerProfile(height: number, length: number): [number, number][] {
  const inRun = [[0, 0], [0.22, 0.06], [0.44, 0.2], [0.64, 0.42], [0.82, 0.7], [1, 1]];
  return [
    ...inRun.map(([along, up]): [number, number] => [length * (0.5 - along * 0.62), up * height]),
    [length * (0.5 - kickerDeckEnd), height * 1.04],
    [-length / 2, 0],
  ];
}

/** The walls flare out toward the base. */
export function kickerHalfWidth(width: number, height: number, y: number) {
  return width / 2 + 0.35 * (1 - y / height);
}
