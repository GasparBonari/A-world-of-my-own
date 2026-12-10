import { usePlayerStore } from "../../state/playerStore";
import { useUiStore } from "../../state/uiStore";
import { ambienceLevels, waveSwell, windGust } from "./soundMix";

/**
 * The island's sound (7d.10, D105): the sea and the wind, synthesised from noise with Web Audio, so there are no
 * audio files. WorldCanvas's chunk imports this module only once the visitor turns Sound on.
 */
const volume = 0.8;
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

export function startSound() {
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
  const wind = loop(noise(context, 4, false), "bandpass", 600, 0.9);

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
    // Reading a section over the island turns the island down.
    const duck = useUiStore.getState().panel ? 0.4 : 1;
    const level = ambienceLevels(usePlayerStore.getState().position.y);
    const swell = waveSwell(now);
    const gust = windGust(now);
    waves.gain.gain.setTargetAtTime(level.waves * duck * (0.2 + 0.8 * swell) * 0.9, now, 0.15);
    waves.filter.frequency.setTargetAtTime(250 + 900 * swell, now, 0.15);
    wind.gain.gain.setTargetAtTime(level.wind * duck * (0.25 + 0.75 * gust) * 0.35, now, 0.15);
    wind.filter.frequency.setTargetAtTime(350 + 700 * gust, now, 0.15);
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
