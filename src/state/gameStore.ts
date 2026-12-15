import { create } from "zustand";
import { createGameInput } from "../games/core/input";
import { readRecord, recordKey, writeRecord } from "../games/core/records";
import { transition, type GameEvent, type GameId, type GameSession } from "../games/core/session";

export { actionForKey, gameActionsFor, gameControls, type GameAction } from "../games/core/input";

export const gameInput = createGameInput();

type GameState = {
  session: GameSession | null;
  best: number | null;
  newRecord: boolean;
  surfMessage: string | null;
  /** The take-off window is open: the HUD marks the pop-up cue. */
  surfPop: boolean;
  surfRiding: boolean;
  /** Carrying or wading, where Run and Walk apply. */
  surfOnFoot: boolean;
  /** The touch Run toggle; the keyboard holds Shift instead. */
  surfRun: boolean;
  send: (event: GameEvent) => void;
};

function storedBest(game: GameId): number | null {
  try {
    return readRecord(window.localStorage.getItem(recordKey(game)));
  } catch {
    return null;
  }
}

function saveBest(game: GameId, points: number) {
  try {
    window.localStorage.setItem(recordKey(game), writeRecord(points));
  } catch {
    // Keep the result available for this visit when storage is disabled.
  }
}

export const useGameStore = create<GameState>((set, get) => {
  const visitBests = new Map<GameId, number>();
  function bestFor(game: GameId) {
    const best = Math.max(visitBests.get(game) ?? -1, storedBest(game) ?? -1);
    return best < 0 ? null : best;
  }

  return {
    session: null,
    best: null,
    newRecord: false,
    surfMessage: null,
    surfPop: false,
    surfRiding: false,
    surfOnFoot: false,
    surfRun: false,
    send(event) {
      const current = get();
      const session = transition(current.session, event);
      if (session === current.session) return;
      if (session?.phase !== current.session?.phase) gameInput.clear();

      // A finished run, or a free ride's wave, competes for the stored record.
      const scored = session?.phase === "result" ? session.score.points
        : session && session.waves.count > (current.session?.waves.count ?? 0) ? session.waves.last : null;
      let { best, newRecord } = current;
      if (session && scored !== null) {
        const previousBest = bestFor(session.game);
        newRecord = previousBest === null || scored > previousBest;
        best = newRecord ? scored : previousBest;
        if (newRecord) {
          visitBests.set(session.game, scored);
          saveBest(session.game, scored);
        }
      } else {
        if (!session) best = null;
        else if (!current.session) best = bestFor(session.game);
        // The last wave's card keeps its record flag until the next wave.
        newRecord = Boolean(session?.waves.count) && newRecord;
      }
      set({
        session, best, newRecord,
        surfMessage: session ? current.surfMessage : null,
        surfPop: session !== null && current.surfPop,
        surfRiding: session !== null && current.surfRiding,
        surfOnFoot: session !== null && current.surfOnFoot,
        surfRun: session !== null && current.surfRun,
      });
    },
  };
});
