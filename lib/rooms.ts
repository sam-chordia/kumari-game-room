import { redis } from "./redis";
import type { BaseRoom, GameKind, Player } from "./engine/types";

const ROOM_TTL = 60 * 60 * 24; // 24 hours
const LOG_CAP = 40;

function key(code: string) {
  return `room:${code}`;
}

function genCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
  let s = "";
  for (let i = 0; i < 4; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return s;
}

export async function getRoom(code: string): Promise<BaseRoom | null> {
  const data = await redis().get<BaseRoom>(key(code.toUpperCase()));
  return data ?? null;
}

export async function saveRoom(room: BaseRoom): Promise<void> {
  room.updatedAt = Date.now();
  if (room.log.length > LOG_CAP) {
    room.log = room.log.slice(-LOG_CAP);
  }
  await redis().set(key(room.code), room, { ex: ROOM_TTL });
}

export async function createRoom(opts: {
  game: GameKind;
  hostId: string;
  hostName: string;
  initialState: unknown;
}): Promise<BaseRoom> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = genCode();
    const existing = await redis().get(key(code));
    if (existing) continue;
    const now = Date.now();
    const room: BaseRoom = {
      code,
      game: opts.game,
      hostId: opts.hostId,
      players: [
        {
          id: opts.hostId,
          name: opts.hostName,
          seat: 0,
          connected: true,
          joinedAt: now,
        },
      ],
      status: "waiting",
      createdAt: now,
      updatedAt: now,
      version: 1,
      state: opts.initialState,
      log: [{ t: now, text: `${opts.hostName} opened the room.` }],
    };
    await saveRoom(room);
    return room;
  }
  throw new Error("Could not allocate a room code");
}

export async function joinRoom(opts: {
  code: string;
  playerId: string;
  playerName: string;
  maxPlayers: number;
}): Promise<{ room: BaseRoom; rejoined: boolean }> {
  const room = await getRoom(opts.code);
  if (!room) throw new Error("Room not found");

  const existing = room.players.find((p) => p.id === opts.playerId);
  if (existing) {
    existing.connected = true;
    existing.name = opts.playerName;
    room.version += 1;
    room.log.push({ t: Date.now(), text: `${opts.playerName} reconnected.` });
    await saveRoom(room);
    return { room, rejoined: true };
  }

  if (room.status !== "waiting") {
    throw new Error("Game already in progress");
  }
  if (room.players.length >= opts.maxPlayers) {
    throw new Error("Room is full");
  }

  const player: Player = {
    id: opts.playerId,
    name: opts.playerName,
    seat: room.players.length,
    connected: true,
    joinedAt: Date.now(),
  };
  room.players.push(player);
  room.version += 1;
  room.log.push({ t: Date.now(), text: `${opts.playerName} joined.` });
  await saveRoom(room);
  return { room, rejoined: false };
}

export function appendLog(room: BaseRoom, text: string) {
  room.log.push({ t: Date.now(), text });
}
