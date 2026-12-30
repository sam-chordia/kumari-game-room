import { NextResponse } from "next/server";
import { getRoom, saveRoom, appendLog } from "@/lib/rooms";
import { getPlayer } from "@/lib/player";
import { applyUno, type UnoAction } from "@/lib/engine/uno";
import { applyMD, type MDActionInput } from "@/lib/engine/monopoly-deal";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const me = await getPlayer(req);
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const room = await getRoom(code);
  if (!room) return NextResponse.json({ error: "Room not found" }, { status: 404 });
  if (!room.players.find((p) => p.id === me.id)) {
    return NextResponse.json({ error: "Not in this room" }, { status: 403 });
  }

  try {
    const log = (msg: string) => appendLog(room, msg);
    if (room.game === "uno") {
      applyUno(room, me.id, body as UnoAction, log);
    } else {
      applyMD(room, me.id, body as MDActionInput, log);
    }
    room.version += 1;
    await saveRoom(room);
    return NextResponse.json({ ok: true, version: room.version });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Illegal move";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
