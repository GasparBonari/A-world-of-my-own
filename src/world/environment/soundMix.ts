/** The soundscape's pure parts (7d.10): how loud the sea and wind are where the player stands, and how they move. */
const unit = (value: number) => Math.min(1, Math.max(0, value));

/** The sea is loudest on the shore and fades up the island; the wind rises toward the summit. */
export function ambienceLevels(height: number) {
  return { waves: 0.15 + 0.85 * unit(1 - (height - 2) / 28), wind: 0.2 + 0.8 * unit((height - 6) / 50) };
}

/** Each wave swells and breaks; two unrelated periods vary the sets. */
export function waveSwell(time: number) {
  const wave = 0.5 - 0.5 * Math.cos(2 * Math.PI * time / 7.3);
  const set = 0.5 - 0.5 * Math.cos(2 * Math.PI * time / 11.9);
  return wave * wave * (0.55 + 0.45 * set);
}

/** Slow gusts between 0 and 1. */
export function windGust(time: number) {
  return 0.5 + 0.3 * Math.sin(time * 0.83) + 0.2 * Math.sin(time * 0.37 + 1.3);
}

/** A small seeded generator, so the synthesised chorus and fire are testable. Values in [0, 1). */
export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 0x100000000;
  };
}

export type ChorusTime = "morning" | "day" | "goldenHour" | "night";

/**
 * How loud the birds and crickets are (10.7): a dawn chorus in the morning, fewer birds through the day, crickets
 * joining at golden hour and taking over at night. Birds keep off the shore and the summit, crickets live in the
 * grass below the snow, and rain quietens both *(tune)*.
 */
export function chorusLevels(time: ChorusTime, height: number, rain: number) {
  const birds = { morning: 1, day: 0.6, goldenHour: 0.45, night: 0 }[time];
  const crickets = { morning: 0, day: 0, goldenHour: 0.3, night: 1 }[time];
  const inland = unit((height - 1) / 4);
  return {
    birds: birds * inland * unit(1 - (height - 35) / 15) * (1 - 0.8 * rain),
    crickets: crickets * inland * unit(1 - (height - 22) / 8) * (1 - 0.6 * rain),
  };
}

/** The campfire crackles within about 16 m, growing as the player comes close. */
export function campfireLevel(distance: number) {
  return unit(1 - (distance - 1.5) / 14.5) ** 2;
}

export type BirdNote = { at: number; duration: number; from: number; to: number; gain: number };

/** One bird's phrase: a run of falling tweets, a two-note whistle or a quick trill. Times in seconds from its start. */
export function birdPhrase(random: () => number): BirdNote[] {
  const pitch = 0.85 + 0.3 * random();
  const kind = random();
  if (kind < 0.45) {
    const count = 3 + Math.floor(random() * 3);
    return Array.from({ length: count }, (_, index) => ({
      at: index * 0.14, duration: 0.07 + 0.02 * random(), from: 4200 * pitch, to: 3100 * pitch, gain: 0.8 - 0.1 * index,
    }));
  }
  if (kind < 0.75) {
    return [
      { at: 0, duration: 0.24, from: 3900 * pitch, to: 3800 * pitch, gain: 0.7 },
      { at: 0.32, duration: 0.3, from: 3300 * pitch, to: 3200 * pitch, gain: 0.6 },
    ];
  }
  const count = 8 + Math.floor(random() * 5);
  return Array.from({ length: count }, (_, index) => ({
    at: index * 0.055, duration: 0.03, from: 5000 * pitch, to: 4600 * pitch, gain: 0.5,
  }));
}

/**
 * A chorus of three crickets that loops without a seam: every chirp period and carrier fits the loop a whole number
 * of times. Each chirp is three or four pulses at about 30 Hz.
 */
export function fillCrickets(data: Float32Array, sampleRate: number, random: () => number) {
  const seconds = data.length / sampleRate;
  data.fill(0);
  for (let cricket = 0; cricket < 3; cricket++) {
    const carrier = Math.round((4200 + 1000 * random()) * seconds) / seconds;
    const period = seconds / Math.round(seconds / (0.45 + 0.25 * random()));
    const pulseRate = 28 + 6 * random();
    const pulses = 3 + Math.floor(random() * 2);
    const offset = random() * period;
    const gain = 0.18 + 0.1 * random();
    for (let index = 0; index < data.length; index++) {
      const time = index / sampleRate;
      const inChirp = ((time + offset) % period) * pulseRate;
      if (inChirp >= pulses) continue;
      const pulse = Math.sin(Math.PI * (inChirp % 1)) ** 2;
      data[index] += gain * pulse * Math.sin(2 * Math.PI * carrier * time);
    }
  }
  return data;
}

/**
 * The campfire's crackle: sharp pops of decaying noise at about 14 a second, a few of them loud snaps. A pop that runs
 * past the end wraps to the start, so the loop has no seam.
 */
export function fillCrackle(data: Float32Array, sampleRate: number, random: () => number) {
  data.fill(0);
  const pops = Math.round(14 * data.length / sampleRate);
  for (let pop = 0; pop < pops; pop++) {
    const start = Math.floor(random() * data.length);
    const snap = random() < 0.08;
    const decay = sampleRate * (snap ? 0.012 : 0.002 + 0.004 * random());
    const gain = snap ? 0.9 : 0.15 + 0.35 * random();
    for (let index = 0; index < decay * 5; index++) {
      const at = (start + index) % data.length;
      data[at] += gain * Math.exp(-index / decay) * (random() * 2 - 1);
    }
  }
  for (let index = 0; index < data.length; index++) data[index] = Math.max(-1, Math.min(1, data[index]));
  return data;
}
