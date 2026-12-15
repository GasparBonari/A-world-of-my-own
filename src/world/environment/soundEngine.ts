import { usePlayerStore } from "../../state/playerStore";
import { rideAudio } from "../../state/rideAudio";
import { seaAudio } from "../../state/seaAudio";
import { timeOfDayAt, useSettingsStore } from "../../state/settingsStore";
import { useUiStore } from "../../state/uiStore";
import { useWorldStore } from "../../state/worldStore";
import {
  ambienceLevels, birdPhrase, campfireLevel, chorusLevels, fillCrackle, fillCrickets, waveSwell, windGust,
} from "./soundMix";

/**
 * The island and slope use synthesised noise, and the island's birds, crickets and campfire are synthesised too
 * (10.7). This module loads when the visitor turns Sound on.
 */
const volume = 0.8;
// Bird phrases a second at full chorus (tune).
const birdRate = 0.7;
const gestures = ["pointerdown", "keydown", "touchend"] as const;

/** Seconds of white or brown noise that loop without a seam: the tail is cross-faded into the head. */
function noise(context: AudioContext, seconds: number, brown: boolean) {
  const length = context.sampleRate * seconds;
  const fade = context.sampleRate / 4;
  const raw = new Float32Array(length + fade);
  let last = 0;
  for (let index = 0; index < raw.length; index++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    raw[index] = brown ? last * 3.5 : white;
  }
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  data.set(raw.subarray(0, length));
  for (let index = 0; index < fade; index++) {
    const mix = index / fade;
    data[index] = raw[index] * mix + raw[length + index] * (1 - mix);
  }
  return buffer;
}

/** A buffer filled once by one of the soundMix synthesisers. */
function synthesised(context: AudioContext, seconds: number,
  fill: (data: Float32Array, sampleRate: number, random: () => number) => Float32Array) {
  const buffer = context.createBuffer(1, Math.round(context.sampleRate * seconds), context.sampleRate);
  fill(buffer.getChannelData(0), context.sampleRate, Math.random);
  return buffer;
}

/** The time of day the island shows, as the Time of day setting picks it. */
function shownTime() {
  const { timeOfDay } = useSettingsStore.getState();
  return timeOfDay === "clock" ? timeOfDayAt(new Date().getHours()) : timeOfDay;
}

/** What the island tells the engine: where its campfire burns and how hard it rains now. */
export type SoundIsland = { campfire?: { x: number; z: number }; rain: () => number };

export function startSound({ campfire, rain }: SoundIsland) {
  const context = new AudioContext();
  const master = context.createGain();
  master.gain.value = 0;
  master.connect(context.destination);
  master.gain.setTargetAtTime(volume, context.currentTime, 0.6);

  const loop = (buffer: AudioBuffer, type: BiquadFilterType, frequency: number, q: number) => {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    gain.gain.value = 0;
    source.buffer = buffer;
    source.loop = true;
    source.connect(filter).connect(gain).connect(master);
    source.start();
    return { filter, gain };
  };
  const waves = loop(noise(context, 8, true), "lowpass", 400, 0.5);
  const white = noise(context, 4, false);
  const wind = loop(white, "bandpass", 600, 0.9);
  const carve = loop(white, "highpass", 1600, 0.6);
  const crickets = loop(synthesised(context, 6, fillCrickets), "highpass", 2500, 0.5);
  const crackle = loop(synthesised(context, 8, fillCrackle), "highpass", 700, 0.5);
  const roar = loop(noise(context, 5, true), "lowpass", 300, 0.5);
  const birds = context.createGain();
  birds.gain.value = 0.08;
  birds.connect(master);

  /** One bird's phrase from somewhere around the player. */
  const sing = (at: number) => {
    const pan = context.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(birds);
    const notes = birdPhrase(Math.random);
    for (const { at: offset, duration, from, to, gain } of notes) {
      const start = at + offset;
      const tone = context.createOscillator();
      const envelope = context.createGain();
      tone.frequency.setValueAtTime(from, start);
      tone.frequency.exponentialRampToValueAtTime(to, start + duration);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(gain, start + Math.min(0.01, duration / 3));
      envelope.gain.linearRampToValueAtTime(0, start + duration);
      tone.connect(envelope).connect(pan);
      tone.start(start);
      tone.stop(start + duration + 0.02);
    }
  };

  // Browsers start audio only after a gesture; a returning visitor's first click or key starts it.
  const resume = () => void context.resume();
  const visibility = () => void (document.hidden ? context.suspend() : context.resume());
  for (const gesture of gestures) window.addEventListener(gesture, resume, { passive: true });
  document.addEventListener("visibilitychange", visibility);

  let mixed = -1;
  let frame = 0;
  const tick = () => {
    frame = requestAnimationFrame(tick);
    const now = context.currentTime;
    if (now - mixed < 0.1) return;
    mixed = now;
    const { panel, settingsOpen } = useUiStore.getState();
    const { game } = useWorldStore.getState();
    const snowboarding = game === "snowboard";
    // Games pause under Settings as well as under a panel.
    const duck = (panel || (game && settingsOpen)) ? 0.4 : 1;
    const gust = windGust(now);
    if (snowboarding) {
      const { speed, edge } = rideAudio;
      waves.gain.gain.setTargetAtTime(0, now, 0.15);
      wind.gain.gain.setTargetAtTime((0.08 + 0.32 * speed) * (0.5 + 0.5 * gust) * duck, now, 0.15);
      wind.filter.frequency.setTargetAtTime(420 + 560 * speed + 240 * gust, now, 0.15);
      carve.gain.gain.setTargetAtTime(edge * 0.16 * duck, now, 0.05);
      carve.filter.frequency.setTargetAtTime(1600, now, 0.05);
      for (const layer of [crickets, crackle, roar]) layer.gain.gain.setTargetAtTime(0, now, 0.15);
    } else {
      const level = ambienceLevels(usePlayerStore.getState().position.y);
      // The break's sets carry the sea; the steady wash keeps it alive in a lull.
      // A surfer hears the breaking waves around them louder and brighter than the shore does.
      const close = game === "surf" ? rideAudio.surf : 0;
      const swell = Math.max(0.3 * waveSwell(now) + 0.7 * seaAudio.surf, close);
      waves.gain.gain.setTargetAtTime(level.waves * duck * (0.2 + 0.8 * swell) * (0.9 + 0.35 * close), now, 0.15);
      waves.filter.frequency.setTargetAtTime(250 + 900 * swell + 600 * close, now, 0.15);
      wind.gain.gain.setTargetAtTime(level.wind * duck * (0.25 + 0.75 * gust) * 0.35, now, 0.15);
      wind.filter.frequency.setTargetAtTime(350 + 700 * gust, now, 0.15);
      // A surfboard's rail hisses lower than a snowboard's edge.
      carve.gain.gain.setTargetAtTime(game === "surf" ? rideAudio.edge * 0.12 * duck : 0, now, 0.05);
      carve.filter.frequency.setTargetAtTime(1100, now, 0.05);
      // The island's chorus (10.7): birds by day, crickets at night, and the campfire as the player nears it.
      const { position } = usePlayerStore.getState();
      const chorus = chorusLevels(shownTime(), position.y, rain());
      crickets.gain.gain.setTargetAtTime(chorus.crickets * duck * 0.45, now, 0.5);
      if (Math.random() < chorus.birds * duck * birdRate * 0.1) sing(now + 0.05);
      const near = campfire ? campfireLevel(Math.hypot(position.x - campfire.x, position.z - campfire.z)) : 0;
      crackle.gain.gain.setTargetAtTime(near * duck * 0.6, now, 0.2);
      roar.gain.gain.setTargetAtTime(near * duck * 0.4, now, 0.2);
    }
  };
  tick();

  return () => {
    cancelAnimationFrame(frame);
    for (const gesture of gestures) window.removeEventListener(gesture, resume);
    document.removeEventListener("visibilitychange", visibility);
    master.gain.setTargetAtTime(0, context.currentTime, 0.1);
    window.setTimeout(() => void context.close(), 500);
  };
}
