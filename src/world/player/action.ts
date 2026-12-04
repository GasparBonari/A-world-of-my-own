import type { PlayerState } from "../../state/playerStore";
import { poseFps, poseFrameAt } from "./poseSampler";
import { characterPoses } from "./poses";

export type Placement = Pick<PlayerState, "position" | "facing">;
/** Where the hips rest on a seat, and where the player stands before sitting and after leaving it. */
export type Seat = { seat: Placement; stand: Placement };
export type ActionKind = "interact" | "sit" | "type" | "stand";

/** A scripted pose that drives the player instead of the controller. */
export type PlayerAction = {
  kind: ActionKind;
  time: number;
  from: Placement;
  to: Placement;
  seat?: Seat;
  /** The panel opens once, at the moment that reads as using the object. */
  pendingOpen: boolean;
};

const { interact, sit } = characterPoses;
const interactOpenFrame = 5;
const typeOpenFrame = 3;
const sitLastFrame = sit.duration - 1;

// The root crouches in place, then hops onto the seat while turning to face it.
function sitProgress(frame: number) {
  return Math.min(1, Math.max(0, (frame - 2) / 3));
}

function turnProgress(frame: number) {
  return Math.min(1, (frame + 1) / 3);
}

function blend(from: Placement, to: Placement, ratio: number): Placement {
  const turn = to.facing - from.facing;
  return {
    position: {
      x: from.position.x + (to.position.x - from.position.x) * ratio,
      y: from.position.y + (to.position.y - from.position.y) * ratio,
      z: from.position.z + (to.position.z - from.position.z) * ratio,
    },
    facing: from.facing + Math.atan2(Math.sin(turn), Math.cos(turn)) * ratio,
  };
}

function place({ position, facing }: Placement): Placement {
  return { position: { ...position }, facing };
}

export function startInteract(player: Placement, target: { x: number; z: number }): PlayerAction {
  const dx = target.x - player.position.x;
  const dz = target.z - player.position.z;
  const facing = dx || dz ? Math.atan2(dx, dz) : player.facing;
  return {
    kind: "interact", time: 0, from: place(player), to: { position: { ...player.position }, facing }, pendingOpen: true,
  };
}

export function startSit(player: Placement, seat: Seat): PlayerAction {
  return { kind: "sit", time: 0, from: place(player), to: place(seat.seat), seat, pendingOpen: true };
}

/** Movement or Esc asks to leave: a seated player stands, and an interaction ends once its panel has opened. */
export function leaveAction(action: PlayerAction): PlayerAction | null {
  const { kind, seat } = action;
  if (kind === "interact") return action.pendingOpen ? action : null;
  if (!seat || kind === "stand") return action;
  // Leaving mid-sit reverses from the same frame so the pose doesn't jump.
  const frame = kind === "sit" ? Math.min(poseFrameAt(action.time), sitLastFrame) : sitLastFrame;
  return {
    kind: "stand", time: (sitLastFrame - frame) / poseFps, from: place(seat.seat), to: place(seat.stand), seat,
    pendingOpen: false,
  };
}

export type ActionStep = {
  action: PlayerAction | null;
  placement: Placement;
  state: PlayerState["state"];
  opens: boolean;
};

export function stepAction(action: PlayerAction, delta: number, reducedMotion: boolean): ActionStep {
  const time = action.time + Math.max(0, delta);
  // Reduced motion lands every action on its final frame.
  const frame = reducedMotion ? Infinity : poseFrameAt(time);
  const { kind, from, to, seat, pendingOpen } = action;

  switch (kind) {
    case "interact": {
      const opens = pendingOpen && frame >= interactOpenFrame;
      if (frame >= interact.duration) return { action: null, placement: place(to), state: "idle", opens };
      return {
        action: { ...action, time, pendingOpen: pendingOpen && !opens },
        placement: blend(from, to, turnProgress(frame)),
        state: kind,
        opens,
      };
    }
    case "sit": {
      if (frame < sit.duration) {
        return { action: { ...action, time }, placement: blend(from, to, sitProgress(frame)), state: kind, opens: false };
      }
      const typing: PlayerAction = { kind: "type", time: 0, from: place(to), to: place(to), seat, pendingOpen };
      // Reduced motion skips straight to the seat, so the panel opens now.
      return reducedMotion ? stepAction(typing, 0, true) : { action: typing, placement: place(to), state: "type", opens: false };
    }
    case "type": {
      const playing = reducedMotion ? 0 : time;
      const opens = pendingOpen && (reducedMotion || frame >= typeOpenFrame);
      return { action: { ...action, time: playing, pendingOpen: pendingOpen && !opens }, placement: place(to), state: kind, opens };
    }
    case "stand": {
      if (frame >= sit.duration) return { action: null, placement: place(to), state: "idle", opens: false };
      const ratio = 1 - sitProgress(sitLastFrame - frame);
      return { action: { ...action, time }, placement: blend(from, to, ratio), state: kind, opens: false };
    }
  }
}
