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
  surfRiding: boolean;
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
    surfRiding: false,
    send(event) {
      const current = get();
      const session = transition(current.session, event);
      if (session === current.session) return;
      if (session?.phase !== current.session?.phase) gameInput.clear();

      if (session?.phase === "result") {
        const previousBest = bestFor(session.game);
        const points = session.score.points;
        const newRecord = previousBest === null || points > previousBest;
        const best = newRecord ? points : previousBest;
        if (newRecord) {
          visitBests.set(session.game, points);
          saveBest(session.game, points);
        }
        set({ session, best, newRecord });
        return;
      }
      let best = current.best;
      if (!session) best = null;
      else if (!current.session) best = bestFor(session.game);
      set({
        session, best, newRecord: false,
        surfMessage: session ? current.surfMessage : null,
        surfRiding: session !== null && current.surfRiding,
      });
    },
  };
});
