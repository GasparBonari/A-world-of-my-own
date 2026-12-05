const spriteFps = 10;

export const smokePuffs = 5;

export function advanceAmbience(time: number, delta: number, reduced: boolean) {
  return reduced ? time : time + Math.min(delta, 0.05);
}

export function ambientFrame(time: number) {
  return Math.floor(time * spriteFps);
}

export function sampleSmoke(frame: number, index: number) {
  const age = (frame / 46 + index / smokePuffs + 0.08) % 1;
  return {
    x: 1.8 * age * age + 0.18 * age * Math.sin(index * 2.4),
    y: 0.12 + 3.15 * age,
    z: -0.85 * age * age,
    size: 0.48 + 1.28 * age,
    opacity: Math.min(age * 20, 1) * (1 - age ** 2),
  };
}

export function sampleButterfly(frame: number, index: number) {
  const phase = frame * 0.16 + index * 2.4;
  return {
    x: 0.68 * Math.sin(phase),
    y: 0.21 * Math.sin(phase * 2),
    z: 0.42 * Math.cos(phase),
    wings: [0.7, 1, 0.66, 0.29][(frame + index) % 4],
  };
}
