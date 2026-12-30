import { NextResponse } from "next/server";
import { getPlayer } from "@/lib/player";
import { joinRoom, getRoom } from "@/lib/rooms";
import { UNO_MAX_PLAYERS } from "@/lib/engine/uno";
import { MD_MAX_PLAYERS } from "@/lib/engine/monopoly-deal";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const me = await getPlayer(req);
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const existing = await getRoom(code);
  if (!existing) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  const max = existing.game === "uno" ? UNO_MAX_PLAYERS : MD_MAX_PLAYERS;
  try {
    const result = await joinRoom({
      code,
      playerId: me.id,
      playerName: me.name,
      maxPlayers: max,
    });
    return NextResponse.json({ code: result.room.code });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Join failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
