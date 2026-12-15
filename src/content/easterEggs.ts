/**
 * The island's easter eggs (10.8): short notes found out in the world. They are flavour only, never the one place a
 * piece of the portfolio lives, and say nothing private. The owner picked the eggs; the bottle's message is the
 * agent's, as he asked.
 */
export const easterEggNotes = {
  bottle: {
    title: "A message in a bottle",
    body: "Ahoy, explorer! If you're reading this, you've wandered further than most. Thanks for taking the long way round. The island keeps a few more secrets.",
  },
  troll: {
    title: "A sign under the bridge",
    body: "No toll for visitors. Mind the deer. — The Troll",
  },
  lighthouse: {
    title: "The lighthouse",
    body: "The lamp flashes ···· ·· across the sea: Morse for HI.",
  },
  sandcastle: {
    title: "The sandcastle",
    body: "Someone is building it back, one bucket at a time.",
  },
} as const satisfies Record<string, { title: string; body: string }>;

export type EasterEggNoteId = keyof typeof easterEggNotes;
