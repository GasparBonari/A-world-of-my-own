import type { GameId } from "./session";

export const gameControls = {
  paddle: { label: "Paddle", keys: ["W", "ArrowUp"], hint: "W / ↑" },
  run: { label: "Run", keys: ["Shift"], hint: "Shift" },
  dive: { label: "Duck-dive", keys: ["C"], hint: "C" },
  left: { label: "Left", keys: ["A", "ArrowLeft"], hint: "A / ←" },
  right: { label: "Right", keys: ["D", "ArrowRight"], hint: "D / →" },
  brake: { label: "Brake", keys: ["S", "ArrowDown"], hint: "S / ↓" },
  jump: { label: "Jump", keys: ["Space"], hint: "Space" },
  trick: { label: "Trick", keys: ["X"], hint: "X" },
} as const;

export type GameAction = keyof typeof gameControls;
export const gameActions = Object.keys(gameControls) as GameAction[];
/** Each game's actions, in the order its controls list and touch buttons show them. */
export const gameActionsFor = {
  snowboard: ["left", "right", "brake", "jump", "trick"],
  surf: ["paddle", "run", "left", "right", "dive", "jump"],
} as const satisfies Record<GameId, readonly GameAction[]>;

const bindings = new Map(gameActions.flatMap((action) => gameControls[action].keys.map((key) =>
  [key.toLowerCase(), action] as const)));

export function actionForKey(key: string) {
  return bindings.get(key === " " ? "space" : key.toLowerCase());
}

/** Keep sources independent so releasing one key or finger leaves others held. */
export function createGameInput() {
  const held = new Map<string, GameAction>();
  const presses = new Set<GameAction>();

  function isHeld(action: GameAction) {
    for (const value of held.values()) if (value === action) return true;
    return false;
  }

  return {
    press(action: GameAction, source: string) {
      if (!held.has(source) && !isHeld(action)) presses.add(action);
      held.set(source, action);
    },
    release: (source: string) => held.delete(source),
    isHeld,
    takePress: (action: GameAction) => presses.delete(action),
    clear() {
      held.clear();
      presses.clear();
    },
  };
}
