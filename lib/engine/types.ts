export type GameKind = "uno" | "monopoly-deal";

export type Player = {
  id: string;          // session-scoped UUID
  name: string;        // display name
  seat: number;        // 0..n-1
  connected: boolean;
  joinedAt: number;
};

export type RoomStatus = "waiting" | "playing" | "ended";

export type BaseRoom = {
  code: string;         // 4-char uppercase
  game: GameKind;
  hostId: string;
  players: Player[];
  status: RoomStatus;
  createdAt: number;
  updatedAt: number;
  version: number;      // incremented on every mutation
  state: unknown;       // game-specific state
  log: LogEntry[];      // recent event log (capped)
  winnerId?: string;
};

export type LogEntry = {
  t: number;
  text: string;
};
