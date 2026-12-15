import type { EggAction } from "../../state/interactionStore";

type EggNote = NonNullable<EggAction["note"]>;

/** International Morse for the letters the lighthouse might send. */
const morse: Readonly<Record<string, string>> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-",
  L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-",
  W: ".--", X: "-..-", Y: "-.--", Z: "--..",
};

/** The lighthouse's word, sent twice (owner's pick, 10.8). */
export const lighthouseWord = "HI";
/** Sprite frames (10 fps) in one Morse unit: a dot lasts 0.2 s. */
export const morseUnit = 2;

/**
 * The message as lit or dark Morse units, sent `times` times: a dot is one unit on and a dash three, with one unit
 * between a letter's marks, three between letters and seven between repeats.
 */
export function morseUnits(text: string, times = 2) {
  const units: boolean[] = [];
  for (let round = 0; round < times; round++) {
    if (round) units.push(...Array<boolean>(7).fill(false));
    [...text.toUpperCase()].forEach((letter, index) => {
      if (index) units.push(false, false, false);
      [...(morse[letter] ?? "")].forEach((mark, markIndex) => {
        if (markIndex) units.push(false);
        units.push(...Array<boolean>(mark === "-" ? 3 : 1).fill(true));
      });
    });
  }
  return units;
}

const signal = morseUnits(lighthouseWord);

/** Whether the beam is lit `frames` sprite frames into the signal, or null once the signal is over. */
export function morseLit(frames: number) {
  if (frames < 0) return null;
  return signal[Math.floor(frames / morseUnit)] ?? null;
}

export type CastleStage = "standing" | "ruin" | "half";
/** Seconds the knocked sandcastle lies in ruins, then half-built, before it stands again (tune). */
export const castleRebuild = { ruin: 12, half: 12 } as const;
/** A player this close to the sandcastle's centre walks into it. */
export const castleReach = 0.55;

export function castleStage(sinceKnock: number): CastleStage {
  if (sinceKnock < 0) return "standing";
  if (sinceKnock < castleRebuild.ruin) return "ruin";
  return sinceKnock < castleRebuild.ruin + castleRebuild.half ? "half" : "standing";
}

/** The eggs' world state for the visit: when the lighthouse last signalled and when the sandcastle fell. */
export function createEggs() {
  let signalled = -Infinity;
  let knocked = -Infinity;
  let inCastle = false;

  /** Knocks the sandcastle over if it stands. */
  function knock(now: number) {
    if (castleStage(now - knocked) !== "standing") return false;
    knocked = now;
    return true;
  }

  return {
    knock,
    /** Knocks the castle over as the player steps into it; one standing in the ruin waits for it to be rebuilt. */
    walk(now: number, inside: boolean) {
      const entered = inside && !inCastle;
      inCastle = inside;
      return entered && knock(now);
    },
    castle: (now: number) => castleStage(now - knocked),
    /** The beam's Morse state at `now`: lit, dark, or null when it sweeps as usual. */
    beam: (now: number, fps: number) => morseLit(Math.floor((now - signalled) * fps)),
    /** Plays an egg's effect and returns the note to show. A sandcastle that is still being rebuilt says so. */
    activate({ effect, note }: EggAction, now: number): EggNote | undefined {
      if (effect === "sandcastle") return knock(now) ? note : "sandcastle";
      if (effect === "morse") signalled = now;
      return note;
    },
  };
}

/** The island's eggs, shared by the interactions that trigger them and the scene and sprites that show them. */
export const eggs = createEggs();
