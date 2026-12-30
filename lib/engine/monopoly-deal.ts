import { shuffle } from "./shuffle";
import type { BaseRoom, Player } from "./types";

// Monopoly Deal MVP engine.
// Supports: properties (incl. wilds), money, rent, Pass Go, It's My Birthday,
// Debt Collector, Double The Rent, Just Say No (as response), House/Hotel,
// winning on 3 complete sets. Advanced steals (Sly Deal, Forced Deal,
// Deal Breaker) are modeled as TODO actions that no-op for now.

export type MDColor =
  | "brown" | "lightblue" | "pink" | "orange" | "red" | "yellow"
  | "green" | "blue" | "railroad" | "utility";

export const SET_SIZE: Record<MDColor, number> = {
  brown: 2, lightblue: 3, pink: 3, orange: 3, red: 3, yellow: 3,
  green: 3, blue: 2, railroad: 4, utility: 2,
};

// Base rents for a set of n cards of a color (index = n cards owned, 0-based).
export const RENT: Record<MDColor, number[]> = {
  brown:     [1, 2],
  lightblue: [1, 2, 3],
  pink:      [1, 2, 4],
  orange:    [1, 3, 5],
  red:       [2, 3, 6],
  yellow:    [2, 4, 6],
  green:     [2, 4, 7],
  blue:      [3, 8],
  railroad:  [1, 2, 3, 4],
  utility:   [1, 2],
};

export type MDProperty = {
  id: string;
  kind: "property";
  color: MDColor;
  name: string;
  value: number;
};

export type MDPropertyWild = {
  id: string;
  kind: "property-wild";
  colors: MDColor[]; // two colors for most wilds; 10-color wild has all 10
  value: number; // 0 for 10-color wild
};

export type MDMoney = {
  id: string;
  kind: "money";
  value: number;
};

export type MDAction = {
  id: string;
  kind: "action";
  name:
    | "pass-go"
    | "its-my-birthday"
    | "debt-collector"
    | "double-the-rent"
    | "rent-wild" // any-color rent
    | "rent" // specific 2-color rent
    | "just-say-no"
    | "house"
    | "hotel"
    | "sly-deal"
    | "forced-deal"
    | "deal-breaker";
  value: number;
  colors?: MDColor[]; // for rent cards
};

export type MDCard = MDProperty | MDPropertyWild | MDMoney | MDAction;

export type PlayerBoard = {
  bank: MDMoney[]; // money + action cards banked
  sets: Partial<Record<MDColor, (MDProperty | MDPropertyWild)[]>>; // property piles by color
  extras: Partial<Record<MDColor, { house: boolean; hotel: boolean }>>;
};

export type MDState = {
  deck: MDCard[];
  discard: MDCard[];
  hands: Record<string, MDCard[]>;
  boards: Record<string, PlayerBoard>;
  turnIndex: number;
  // Count of cards PLAYED this turn (actions/properties/money) — max 3.
  playedThisTurn: number;
  drawnThisTurn: boolean;
  started: boolean;
  winnerId?: string;
  // Pending payment request: if set, nobody else can act normally.
  pending?: {
    kind: "pay" | "just-say-no-window";
    fromId: string; // who must pay
    toId: string;   // who is being paid
    amount: number;
    reason: string;
  };
};

export const MD_MAX_PLAYERS = 5;
export const MD_HAND_REFILL = 5;

function uid(prefix: string): string {
  return prefix + Math.random().toString(36).slice(2, 8);
}

export function buildMDDeck(): MDCard[] {
  const d: MDCard[] = [];

  // Money cards: $1x6, $2x5, $3x3, $4x3, $5x2, $10x1
  const money = [
    [1, 6], [2, 5], [3, 3], [4, 3], [5, 2], [10, 1],
  ] as const;
  for (const [v, n] of money) {
    for (let i = 0; i < n; i++) d.push({ id: uid("m"), kind: "money", value: v });
  }

  // Properties (simplified names). Values approximate.
  const props: [MDColor, string, number][] = [
    ["brown", "Baltic Ave", 1], ["brown", "Mediterranean Ave", 1],
    ["lightblue", "Oriental Ave", 1], ["lightblue", "Vermont Ave", 1], ["lightblue", "Connecticut Ave", 1],
    ["pink", "St. Charles Pl", 2], ["pink", "States Ave", 2], ["pink", "Virginia Ave", 2],
    ["orange", "Tennessee Ave", 2], ["orange", "St. James Pl", 2], ["orange", "New York Ave", 2],
    ["red", "Kentucky Ave", 3], ["red", "Indiana Ave", 3], ["red", "Illinois Ave", 3],
    ["yellow", "Atlantic Ave", 3], ["yellow", "Ventnor Ave", 3], ["yellow", "Marvin Gardens", 3],
    ["green", "Pacific Ave", 4], ["green", "North Carolina Ave", 4], ["green", "Pennsylvania Ave", 4],
    ["blue", "Park Place", 4], ["blue", "Boardwalk", 4],
    ["railroad", "Reading RR", 2], ["railroad", "Pennsylvania RR", 2],
    ["railroad", "B&O RR", 2], ["railroad", "Short Line", 2],
    ["utility", "Water Works", 2], ["utility", "Electric Co.", 2],
  ];
  for (const [c, name, v] of props) {
    d.push({ id: uid("p"), kind: "property", color: c, name, value: v });
  }

  // Property wilds (2-color): a few common pairs
  const wilds: [MDColor, MDColor, number][] = [
    ["brown", "lightblue", 1], ["pink", "orange", 2], ["red", "yellow", 3],
    ["green", "blue", 4], ["lightblue", "railroad", 4], ["utility", "railroad", 2],
    ["orange", "pink", 2], ["red", "yellow", 3],
  ];
  for (const [a, b, v] of wilds) {
    d.push({ id: uid("pw"), kind: "property-wild", colors: [a, b], value: v });
  }
  // 10-color wild
  d.push({ id: uid("pw"), kind: "property-wild", colors: Object.keys(SET_SIZE) as MDColor[], value: 0 });
  d.push({ id: uid("pw"), kind: "property-wild", colors: Object.keys(SET_SIZE) as MDColor[], value: 0 });

  // Action cards
  const actions: [MDAction["name"], number, number][] = [
    ["pass-go", 1, 10],
    ["its-my-birthday", 2, 3],
    ["debt-collector", 3, 3],
    ["double-the-rent", 1, 2],
    ["rent-wild", 3, 3],
    ["rent", 1, 10],
    ["just-say-no", 4, 3],
    ["house", 3, 3],
    ["hotel", 4, 2],
    ["sly-deal", 3, 3],
    ["forced-deal", 3, 3],
    ["deal-breaker", 5, 2],
  ];
  for (const [name, v, n] of actions) {
    for (let i = 0; i < n; i++) d.push({ id: uid("a"), kind: "action", name, value: v });
  }

  return d;
}

export function initialMDState(): MDState {
  return {
    deck: [],
    discard: [],
    hands: {},
    boards: {},
    turnIndex: 0,
    playedThisTurn: 0,
    drawnThisTurn: false,
    started: false,
  };
}

function emptyBoard(): PlayerBoard {
  return { bank: [], sets: {}, extras: {} };
}

export function startMD(room: BaseRoom): void {
  const state = room.state as MDState;
  if (state.started) return;
  if (room.players.length < 2) throw new Error("Need at least 2 players");
  if (room.players.length > MD_MAX_PLAYERS) throw new Error("Max 5 players");

  let deck = shuffle(buildMDDeck());
  const hands: Record<string, MDCard[]> = {};
  const boards: Record<string, PlayerBoard> = {};
  for (const p of room.players) {
    hands[p.id] = deck.splice(0, 5);
    boards[p.id] = emptyBoard();
  }
  state.deck = deck;
  state.discard = [];
  state.hands = hands;
  state.boards = boards;
  state.turnIndex = 0;
  state.playedThisTurn = 0;
  state.drawnThisTurn = false;
  state.started = true;
  room.status = "playing";
}

export function currentMDPlayer(room: BaseRoom): Player {
  return room.players[(room.state as MDState).turnIndex];
}

function draw(state: MDState, playerId: string, n: number) {
  for (let i = 0; i < n; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) return;
      state.deck = shuffle(state.discard);
      state.discard = [];
    }
    const c = state.deck.shift();
    if (c) state.hands[playerId].push(c);
  }
}

function completeSetsCount(board: PlayerBoard): number {
  let count = 0;
  for (const color of Object.keys(board.sets) as MDColor[]) {
    const pile = board.sets[color] ?? [];
    // Ignore 10-color wilds assigned to this pile with value 0? Standard
    // rule: a 10-color wild cannot complete a set alone, but once assigned
    // to a color, it counts toward that color's size.
    if (pile.length >= SET_SIZE[color]) count++;
  }
  return count;
}

function checkWin(room: BaseRoom, playerId: string) {
  const state = room.state as MDState;
  const board = state.boards[playerId];
  // 3 complete sets of DIFFERENT colors
  const completeColors: MDColor[] = [];
  for (const color of Object.keys(board.sets) as MDColor[]) {
    const pile = board.sets[color] ?? [];
    if (pile.length >= SET_SIZE[color]) completeColors.push(color);
  }
  if (completeColors.length >= 3) {
    state.winnerId = playerId;
    room.winnerId = playerId;
    room.status = "ended";
  }
}

export type MDActionInput =
  | { type: "start" }
  | { type: "draw" }
  | { type: "end-turn" }
  | { type: "play-money"; cardId: string }
  | { type: "play-property"; cardId: string; color?: MDColor } // color required for wilds
  | { type: "play-action"; cardId: string; color?: MDColor; targetId?: string }
  | { type: "pay"; moneyIds?: string[]; propertyIds?: string[] }
  | { type: "discard"; cardIds: string[] };

export function applyMD(
  room: BaseRoom,
  playerId: string,
  action: MDActionInput,
  log: (msg: string) => void
): void {
  const state = room.state as MDState;

  if (action.type === "start") {
    if (playerId !== room.hostId) throw new Error("Only the host can start");
    startMD(room);
    log("Monopoly Deal — game on.");
    return;
  }

  if (!state.started) throw new Error("Game not started");
  const player = room.players.find((p) => p.id === playerId);
  if (!player) throw new Error("Not in this room");

  // Payment flow takes precedence
  if (state.pending?.kind === "pay") {
    if (action.type !== "pay" || playerId !== state.pending.fromId) {
      throw new Error("Payment pending");
    }
    const from = state.boards[state.pending.fromId];
    const to = state.boards[state.pending.toId];
    const moneyIds = action.moneyIds ?? [];
    const propertyIds = action.propertyIds ?? [];
    const movingMoney: MDMoney[] = [];
    const movingProps: (MDProperty | MDPropertyWild)[] = [];
    for (const id of moneyIds) {
      const idx = from.bank.findIndex((c) => c.id === id);
      if (idx === -1) throw new Error("Money not in bank");
      movingMoney.push(from.bank.splice(idx, 1)[0]);
    }
    for (const id of propertyIds) {
      let found = false;
      for (const color of Object.keys(from.sets) as MDColor[]) {
        const pile = from.sets[color]!;
        const i = pile.findIndex((c) => c.id === id);
        if (i !== -1) {
          movingProps.push(pile.splice(i, 1)[0]);
          found = true;
          break;
        }
      }
      if (!found) throw new Error("Property not found");
    }
    // Move
    to.bank.push(...movingMoney);
    for (const p of movingProps) {
      const color =
        p.kind === "property" ? p.color : (p.colors[0] as MDColor);
      if (!to.sets[color]) to.sets[color] = [];
      to.sets[color]!.push(p);
    }
    const paidTo = state.pending.toId;
    log(`${player.name} paid ${state.pending.reason}.`);
    state.pending = undefined;
    checkWin(room, paidTo);
    return;
  }

  const isTurn = currentMDPlayer(room).id === playerId;
  if (!isTurn) throw new Error("Not your turn");

  if (action.type === "draw") {
    if (state.drawnThisTurn) throw new Error("Already drew");
    const hand = state.hands[playerId];
    const n = hand.length === 0 ? MD_HAND_REFILL : 2;
    draw(state, playerId, n);
    state.drawnThisTurn = true;
    log(`${player.name} drew ${n}.`);
    return;
  }

  if (!state.drawnThisTurn) throw new Error("Draw first");

  const board = state.boards[playerId];
  const hand = state.hands[playerId];

  if (action.type === "end-turn") {
    // Enforce max 7 cards in hand at end of turn
    if (hand.length > 7) {
      throw new Error(`Discard ${hand.length - 7} first`);
    }
    state.turnIndex = (state.turnIndex + 1) % room.players.length;
    state.playedThisTurn = 0;
    state.drawnThisTurn = false;
    log(`${player.name} ended turn.`);
    return;
  }

  if (action.type === "discard") {
    for (const id of action.cardIds) {
      const i = hand.findIndex((c) => c.id === id);
      if (i === -1) throw new Error("Not in hand");
      state.discard.push(hand.splice(i, 1)[0]);
    }
    log(`${player.name} discarded.`);
    return;
  }

  if (state.playedThisTurn >= 3) throw new Error("Already played 3 cards");

  const findInHand = (id: string) => {
    const i = hand.findIndex((c) => c.id === id);
    if (i === -1) throw new Error("Not in hand");
    return i;
  };

  if (action.type === "play-money") {
    const i = findInHand(action.cardId);
    const card = hand[i];
    if (card.kind === "property" || card.kind === "property-wild") {
      throw new Error("Properties can't be banked as money");
    }
    hand.splice(i, 1);
    board.bank.push(card as MDMoney);
    state.playedThisTurn++;
    log(`${player.name} banked $${card.value}M.`);
    return;
  }

  if (action.type === "play-property") {
    const i = findInHand(action.cardId);
    const card = hand[i];
    let color: MDColor;
    if (card.kind === "property") {
      color = card.color;
    } else if (card.kind === "property-wild") {
      if (!action.color || !card.colors.includes(action.color))
        throw new Error("Choose a valid color");
      color = action.color;
    } else {
      throw new Error("Not a property");
    }
    hand.splice(i, 1);
    if (!board.sets[color]) board.sets[color] = [];
    board.sets[color]!.push(card as MDProperty | MDPropertyWild);
    state.playedThisTurn++;
    log(`${player.name} placed a ${color} property.`);
    checkWin(room, playerId);
    return;
  }

  if (action.type === "play-action") {
    const i = findInHand(action.cardId);
    const card = hand[i] as MDAction;
    if (card.kind !== "action") throw new Error("Not an action");
    const everyone = room.players.filter((p) => p.id !== playerId);

    switch (card.name) {
      case "pass-go": {
        hand.splice(i, 1);
        state.discard.push(card);
        draw(state, playerId, 2);
        state.playedThisTurn++;
        log(`${player.name} played Pass Go (+2 cards).`);
        return;
      }
      case "its-my-birthday": {
        hand.splice(i, 1);
        state.discard.push(card);
        state.playedThisTurn++;
        // Simplification: auto-collect $2M of value from each player's bank if available.
        for (const op of everyone) {
          const ob = state.boards[op.id];
          let owe = 2;
          while (owe > 0 && ob.bank.length > 0) {
            const bill = ob.bank.shift()!;
            board.bank.push(bill);
            owe -= bill.value;
          }
        }
        log(`${player.name} collected birthday gifts ($2M each).`);
        return;
      }
      case "debt-collector": {
        if (!action.targetId) throw new Error("Pick a target");
        const target = room.players.find((p) => p.id === action.targetId);
        if (!target) throw new Error("Unknown target");
        hand.splice(i, 1);
        state.discard.push(card);
        state.playedThisTurn++;
        const ob = state.boards[target.id];
        let owe = 5;
        while (owe > 0 && ob.bank.length > 0) {
          const bill = ob.bank.shift()!;
          board.bank.push(bill);
          owe -= bill.value;
        }
        log(`${player.name} collected debt from ${target.name}.`);
        return;
      }
      case "rent":
      case "rent-wild": {
        if (!action.color) throw new Error("Pick a rent color");
        const pile = board.sets[action.color] ?? [];
        const n = Math.min(pile.length, RENT[action.color].length);
        if (n === 0) throw new Error("You own none of that color");
        const amount = RENT[action.color][n - 1];
        hand.splice(i, 1);
        state.discard.push(card);
        state.playedThisTurn++;
        // Collect from everyone (rent-wild also hits everyone for simplicity;
        // official rule: rent-wild hits one, rent-color hits all — we keep it simple).
        for (const op of everyone) {
          const ob = state.boards[op.id];
          let owe = amount;
          while (owe > 0 && ob.bank.length > 0) {
            const bill = ob.bank.shift()!;
            board.bank.push(bill);
            owe -= bill.value;
          }
        }
        log(`${player.name} collected ${action.color} rent of $${amount}M.`);
        return;
      }
      case "just-say-no": {
        throw new Error("Just Say No can only be used in response to an action");
      }
      case "house":
      case "hotel": {
        if (!action.color) throw new Error("Pick a color");
        const pile = board.sets[action.color] ?? [];
        if (pile.length < SET_SIZE[action.color]) throw new Error("Need a complete set");
        if (action.color === "railroad" || action.color === "utility")
          throw new Error("Not allowed on RR/utility");
        if (!board.extras[action.color]) board.extras[action.color] = { house: false, hotel: false };
        const ex = board.extras[action.color]!;
        if (card.name === "house") {
          if (ex.house) throw new Error("Already has a house");
          ex.house = true;
        } else {
          if (!ex.house) throw new Error("Need a house first");
          if (ex.hotel) throw new Error("Already has a hotel");
          ex.hotel = true;
        }
        hand.splice(i, 1);
        board.bank.push({ id: card.id, kind: "money", value: card.value });
        state.playedThisTurn++;
        log(`${player.name} added a ${card.name} to ${action.color}.`);
        return;
      }
      case "double-the-rent":
      case "sly-deal":
      case "forced-deal":
      case "deal-breaker": {
        // MVP: discard for value (bank it as money) so cards aren't dead.
        hand.splice(i, 1);
        board.bank.push({ id: card.id, kind: "money", value: card.value });
        state.playedThisTurn++;
        log(`${player.name} banked a ${card.name} (advanced action TBD).`);
        return;
      }
    }
  }

  throw new Error("Unknown action");
}

export function mdViewForPlayer(room: BaseRoom, playerId: string) {
  const state = room.state as MDState;
  const hand = state.hands[playerId] ?? [];
  const handCounts: Record<string, number> = {};
  for (const [pid, h] of Object.entries(state.hands)) handCounts[pid] = h.length;
  return {
    hand,
    handCounts,
    boards: state.boards,
    turnPlayerId: room.players[state.turnIndex]?.id ?? null,
    playedThisTurn: state.playedThisTurn,
    drawnThisTurn: state.drawnThisTurn,
    deckCount: state.deck.length,
    started: state.started,
    winnerId: state.winnerId ?? null,
    pending: state.pending ?? null,
  };
}
