import { shuffle } from "./shuffle";
import type { BaseRoom, Player } from "./types";

export type UnoColor = "red" | "yellow" | "green" | "blue";
export type UnoValue =
  | "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"
  | "skip" | "reverse" | "draw2"
  | "wild" | "wild4";

export type UnoCard = {
  id: string;
  color: UnoColor | "wild";
  value: UnoValue;
};

export type UnoState = {
  deck: UnoCard[];
  discard: UnoCard[];              // top of pile is last
  hands: Record<string, UnoCard[]>; // playerId -> cards
  turnIndex: number;                // index into room.players (in seat order)
  direction: 1 | -1;
  activeColor: UnoColor | null;     // chosen color when wild is on top
  mustDraw: number;                 // pending draws from stacked +2/+4
  started: boolean;
  calledUno: Record<string, boolean>; // playerId -> called uno for current state
  winnerId?: string;
};

export const UNO_MAX_PLAYERS = 10;
export const UNO_HAND_SIZE = 7;

// Build a standard 108-card UNO deck.
export function buildUnoDeck(): UnoCard[] {
  const colors: UnoColor[] = ["red", "yellow", "green", "blue"];
  const deck: UnoCard[] = [];
  let uid = 0;
  const push = (color: UnoCard["color"], value: UnoValue) =>
    deck.push({ id: `c${uid++}`, color, value });

  for (const c of colors) {
    push(c, "0");
    for (let n = 1; n <= 9; n++) {
      push(c, String(n) as UnoValue);
      push(c, String(n) as UnoValue);
    }
    for (const v of ["skip", "reverse", "draw2"] as UnoValue[]) {
      push(c, v);
      push(c, v);
    }
  }
  for (let i = 0; i < 4; i++) {
    push("wild", "wild");
    push("wild", "wild4");
  }
  return deck;
}

export function initialUnoState(): UnoState {
  return {
    deck: [],
    discard: [],
    hands: {},
    turnIndex: 0,
    direction: 1,
    activeColor: null,
    mustDraw: 0,
    started: false,
    calledUno: {},
  };
}

export function startUno(room: BaseRoom): void {
  const state = room.state as UnoState;
  if (state.started) return;
  if (room.players.length < 2) throw new Error("Need at least 2 players");

  let deck = shuffle(buildUnoDeck());
  const hands: Record<string, UnoCard[]> = {};
  for (const p of room.players) {
    hands[p.id] = deck.splice(0, UNO_HAND_SIZE);
  }
  // First discard — flip until a numbered card (simpler & safer start)
  let first: UnoCard | undefined;
  while (deck.length > 0) {
    const c = deck.shift()!;
    if (c.color !== "wild" && /^[0-9]$/.test(c.value)) {
      first = c;
      break;
    } else {
      // put special/wild back in middle
      deck.splice(Math.floor(deck.length / 2), 0, c);
    }
  }
  if (!first) throw new Error("Could not find a starter card");

  state.deck = deck;
  state.discard = [first];
  state.hands = hands;
  state.turnIndex = 0;
  state.direction = 1;
  state.activeColor = first.color as UnoColor;
  state.mustDraw = 0;
  state.started = true;
  state.calledUno = {};
  room.status = "playing";
}

export function currentPlayer(room: BaseRoom): Player {
  const state = room.state as UnoState;
  return room.players[state.turnIndex];
}

function nextIndex(room: BaseRoom, from: number, step = 1): number {
  const state = room.state as UnoState;
  const n = room.players.length;
  return (from + state.direction * step + n * 2) % n;
}

export function topCard(state: UnoState): UnoCard {
  return state.discard[state.discard.length - 1];
}

export function canPlay(state: UnoState, card: UnoCard): boolean {
  if (state.mustDraw > 0) {
    // Only stacking is allowed: same draw type on top of a draw.
    const top = topCard(state);
    if (top.value === "draw2" && card.value === "draw2") return true;
    if (top.value === "wild4" && card.value === "wild4") return true;
    return false;
  }
  if (card.color === "wild") return true;
  const top = topCard(state);
  const active = state.activeColor ?? top.color;
  if (card.color === active) return true;
  if (card.value === top.value && top.color !== "wild") return true;
  return false;
}

function drawFromDeck(state: UnoState, n: number): UnoCard[] {
  const out: UnoCard[] = [];
  for (let i = 0; i < n; i++) {
    if (state.deck.length === 0) {
      // reshuffle discard (except top) back into deck
      if (state.discard.length <= 1) break;
      const top = state.discard.pop()!;
      state.deck = shuffle(state.discard);
      state.discard = [top];
    }
    const c = state.deck.shift();
    if (c) out.push(c);
  }
  return out;
}

export type UnoAction =
  | { type: "start" }
  | { type: "play"; cardId: string; chosenColor?: UnoColor }
  | { type: "draw" }
  | { type: "pass" } // after drawing, pass if can't play
  | { type: "callUno" };

export function applyUno(
  room: BaseRoom,
  playerId: string,
  action: UnoAction,
  log: (msg: string) => void
): void {
  const state = room.state as UnoState;

  if (action.type === "start") {
    if (playerId !== room.hostId) throw new Error("Only the host can start");
    startUno(room);
    log("Game started. Good luck!");
    return;
  }

  if (!state.started) throw new Error("Game not started");

  const player = room.players.find((p) => p.id === playerId);
  if (!player) throw new Error("Not in this room");

  const isTurn = currentPlayer(room).id === playerId;

  if (action.type === "callUno") {
    state.calledUno[playerId] = true;
    log(`${player.name} called UNO!`);
    return;
  }

  if (!isTurn) throw new Error("Not your turn");

  const hand = state.hands[playerId];

  if (action.type === "draw") {
    const n = state.mustDraw > 0 ? state.mustDraw : 1;
    const drawn = drawFromDeck(state, n);
    hand.push(...drawn);
    state.mustDraw = 0;
    log(`${player.name} drew ${n} card${n === 1 ? "" : "s"}.`);
    if (n > 1) {
      // Forced draw ends the turn
      state.turnIndex = nextIndex(room, state.turnIndex);
    }
    return;
  }

  if (action.type === "pass") {
    // Only legal after a voluntary single draw if that card can't be played.
    state.turnIndex = nextIndex(room, state.turnIndex);
    log(`${player.name} passed.`);
    return;
  }

  if (action.type === "play") {
    const idx = hand.findIndex((c) => c.id === action.cardId);
    if (idx === -1) throw new Error("Card not in hand");
    const card = hand[idx];
    if (!canPlay(state, card)) throw new Error("Illegal play");
    if (card.color === "wild" && !action.chosenColor) throw new Error("Pick a color");

    hand.splice(idx, 1);
    state.discard.push(card);

    if (card.color === "wild") {
      state.activeColor = action.chosenColor!;
    } else {
      state.activeColor = card.color as UnoColor;
    }

    // UNO penalty: if the player now has exactly 1 card and didn't call UNO,
    // they must draw 2. (Simple house rule — self-declare.)
    if (hand.length === 1 && !state.calledUno[playerId]) {
      const penalty = drawFromDeck(state, 2);
      hand.push(...penalty);
      log(`${player.name} forgot to call UNO and drew 2.`);
    }

    // Win check
    if (hand.length === 0) {
      state.winnerId = playerId;
      room.status = "ended";
      room.winnerId = playerId;
      log(`🏆 ${player.name} wins!`);
      return;
    }

    // Effects
    let advance = 1;
    if (card.value === "skip") {
      advance = 2;
      log(`${player.name} played Skip.`);
    } else if (card.value === "reverse") {
      state.direction = (state.direction === 1 ? -1 : 1) as 1 | -1;
      if (room.players.length === 2) advance = 2; // acts like skip
      log(`${player.name} played Reverse.`);
    } else if (card.value === "draw2") {
      state.mustDraw += 2;
      log(`${player.name} played +2.`);
    } else if (card.value === "wild") {
      log(`${player.name} chose ${action.chosenColor}.`);
    } else if (card.value === "wild4") {
      state.mustDraw += 4;
      log(`${player.name} played Wild +4 (${action.chosenColor}).`);
    } else {
      log(`${player.name} played ${card.color} ${card.value}.`);
    }

    // Reset UNO call for next time cards < 2
    if (hand.length > 1) state.calledUno[playerId] = false;

    state.turnIndex = nextIndex(room, state.turnIndex, advance);
    return;
  }

  throw new Error("Unknown action");
}

// Return a redacted view of state that hides other players' hands.
export function viewForPlayer(room: BaseRoom, playerId: string) {
  const state = room.state as UnoState;
  const hand = state.hands[playerId] ?? [];
  const counts: Record<string, number> = {};
  for (const [pid, h] of Object.entries(state.hands)) counts[pid] = h.length;
  return {
    hand,
    handCounts: counts,
    deckCount: state.deck.length,
    top: topCard(state) ?? null,
    activeColor: state.activeColor,
    direction: state.direction,
    turnPlayerId: room.players[state.turnIndex]?.id ?? null,
    mustDraw: state.mustDraw,
    started: state.started,
    winnerId: state.winnerId ?? null,
    calledUno: state.calledUno,
  };
}
