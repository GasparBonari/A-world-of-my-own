import type { HeightField } from "../terrain/heightField";

export function bakeOceanHeight({ samples, size, spacing }: Pick<HeightField, "samples" | "size" | "spacing">) {
  const data = new Float32Array(samples.length * 2);

  for (let row = 0; row < size; row++) {
    const north = Math.max(0, row - 1);
    const south = Math.min(size - 1, row + 1);
    for (let column = 0; column < size; column++) {
      const west = Math.max(0, column - 1);
      const east = Math.min(size - 1, column + 1);
      const index = row * size + column;
      const dx = (samples[row * size + east] - samples[row * size + west]) / ((east - west) * spacing);
      const dz = (samples[south * size + column] - samples[north * size + column]) / ((south - north) * spacing);
      data[index * 2] = samples[index];
      // Smooth the slope across triangle edges so the outer breaker stays continuous.
      data[index * 2 + 1] = Math.hypot(dx, dz);
    }
  }

  return data;
}
