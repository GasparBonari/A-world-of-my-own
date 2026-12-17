import { describe, expect, it } from "vitest";
import { castleRebuild, castleStage, createEggs, morseLit, morseUnit, morseUnits } from "./eggs";

describe("lighthouse Morse", () => {
  it("spells HI with dots, letter gaps and a pause before the repeat", () => {
    const lit = (units: boolean[]) => units.map((on) => (on ? "=" : ".")).join("");
    expect(lit(morseUnits("HI", 1))).toBe("=.=.=.=...=.=");
    expect(lit(morseUnits("SOS", 1))).toBe("=.=.=...===.===.===...=.=.=");
    expect(morseUnits("HI")).toHaveLength(13 + 7 + 13);
  });

  it("lights the beam unit by unit, then hands it back to its sweep", () => {
    expect(morseLit(-1)).toBeNull();
    expect(morseLit(0)).toBe(true);
    expect(morseLit(morseUnit - 1)).toBe(true);
    expect(morseLit(morseUnit)).toBe(false);
    expect(morseLit(33 * morseUnit)).toBeNull();
  });
});

describe("sandcastle", () => {
  it("stands, falls to a ruin, is half rebuilt, then stands again", () => {
    expect(castleStage(-Infinity)).toBe("standing");
    expect(castleStage(Infinity)).toBe("standing");
    expect(castleStage(0)).toBe("ruin");
    expect(castleStage(castleRebuild.ruin + 1)).toBe("half");
    expect(castleStage(castleRebuild.ruin + castleRebuild.half)).toBe("standing");
  });

  it("only falls while it stands, and says it is being rebuilt otherwise", () => {
    const eggs = createEggs();
    const action = { label: "Knock it over", effect: "sandcastle" } as const;
    expect(eggs.activate(action, 10)).toBeUndefined();
    expect(eggs.castle(10)).toBe("ruin");
    expect(eggs.knock(15)).toBe(false);
    expect(eggs.activate(action, 15)).toBe("sandcastle");
    expect(eggs.castle(10 + castleRebuild.ruin + castleRebuild.half)).toBe("standing");
    expect(eggs.knock(40)).toBe(true);
  });

  it("falls as the player steps in, not again under a player who stays in the ruin", () => {
    const eggs = createEggs();
    expect(eggs.walk(1, false)).toBe(false);
    expect(eggs.walk(2, true)).toBe(true);
    const rebuilt = 2 + castleRebuild.ruin + castleRebuild.half;
    expect(eggs.walk(rebuilt + 1, true)).toBe(false);
    expect(eggs.castle(rebuilt + 1)).toBe("standing");
    expect(eggs.walk(rebuilt + 2, false)).toBe(false);
    expect(eggs.walk(rebuilt + 3, true)).toBe(true);
  });
});

describe("egg activation", () => {
  it("shows a note and starts the lighthouse signal", () => {
    const eggs = createEggs();
    expect(eggs.beam(5, 10)).toBeNull();
    expect(eggs.activate({ label: "Signal the ships", note: "lighthouse", effect: "morse" }, 5)).toBe("lighthouse");
    expect(eggs.beam(5, 10)).toBe(true);
    expect(eggs.beam(5.2, 10)).toBe(false);
    expect(eggs.activate({ label: "Read the sign", note: "troll" }, 6)).toBe("troll");
  });
});
