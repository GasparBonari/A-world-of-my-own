/** How grey the sky is and how hard it rains, each 0–1. Rain never exceeds overcast. */
export type Weather = { overcast: number; rain: number };
export type WeatherName = "clear" | "overcast" | "rain";

export const isWeatherName = (value: unknown): value is WeatherName =>
  value === "clear" || value === "overcast" || value === "rain";

export const weatherStates: Readonly<Record<WeatherName, Weather>> = {
  clear: { overcast: 0, rain: 0 },
  overcast: { overcast: 1, rain: 0 },
  rain: { overcast: 1, rain: 1 },
};

/** Each spell of weather lasts this long, and its last `changeTime` seconds blend into the next (tune). */
export const spellTime = 240;
export const changeTime = 45;

function hash(seed: number, index: number) {
  let value = Math.imul(seed ^ Math.imul(index, 0x9e3779b1), 0x85ebca6b);
  value ^= value >>> 13;
  value = Math.imul(value, 0xc2b2ae35);
  value ^= value >>> 16;
  return (value >>> 0) / 0x100000000;
}

/**
 * The weather of a spell: clear about two thirds of the time, otherwise overcast, with rain in about half of
 * those. The first spell of a visit is always clear, so the island first shows itself as in the references.
 */
export function spellWeather(seed: number, spell: number): WeatherName {
  if (spell <= 0) return "clear";
  const roll = hash(seed, spell);
  return roll < 0.66 ? "clear" : roll < 0.83 ? "overcast" : "rain";
}

/** The weather `seconds` into a visit: a seeded, slow cycle of spells that blend into each other. */
export function weatherAt(seconds: number, seed: number): Weather {
  const time = Math.max(0, seconds);
  const spell = Math.floor(time / spellTime);
  const from = weatherStates[spellWeather(seed, spell)];
  const to = weatherStates[spellWeather(seed, spell + 1)];
  const blend = Math.min(1, Math.max(0, (time - spell * spellTime - (spellTime - changeTime)) / changeTime));
  const eased = blend * blend * (3 - 2 * blend);
  const overcast = from.overcast + (to.overcast - from.overcast) * eased;
  const rain = from.rain + (to.rain - from.rain) * eased;
  return { overcast, rain: Math.min(rain, overcast) };
}

/** Rain falls in a column this wide around the player, from `rainTop` metres above them to `rainBottom` below (tune). */
export const rainTile = 24;
export const rainTop = 7;
export const rainBottom = 2;
/** Metres a drop falls per sprite frame (10 fps), so its streak reads as a fall rather than a hop. */
export const rainStep = 0.8;
const rainFrames = (rainTop + rainBottom) / rainStep;

/**
 * Raindrop `index` on sprite frame `frame`, or null when it is not falling: each fall picks a new spot in the world,
 * and in rain of strength `rain` about that share of the drops fall. The spot is anchored to the world, wrapped into
 * the tile around the player at (`x`, `y`, `z`), so walking never drags the rain along.
 */
export function sampleRain(frame: number, index: number, rain: number, x: number, y: number, z: number) {
  const time = frame + hash(index, 1) * rainFrames;
  const fall = Math.floor(time / rainFrames);
  if (hash(index, fall * 3 + 2) >= rain) return null;
  const wrap = (spot: number, centre: number) => {
    const edge = centre - rainTile / 2;
    return edge + (((spot - edge) % rainTile) + rainTile) % rainTile;
  };
  return {
    x: wrap(hash(index, fall * 3 + 3) * rainTile, x),
    y: y + rainTop - (time - fall * rainFrames) * rainStep,
    z: wrap(hash(index, fall * 3 + 4) * rainTile, z),
  };
}

/** The island's weather now, written each frame by its scene and read by the post pass. */
let shown: Weather | null = null;

export function registerWeather(weather: Weather) {
  shown = weather;
  return () => {
    if (shown === weather) shown = null;
  };
}

export const registeredWeather = () => shown;
