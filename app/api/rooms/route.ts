import { NextResponse } from "next/server";
import { getPlayer } from "@/lib/player";
import { createRoom } from "@/lib/rooms";
import type { GameKind } from "@/lib/engine/types";
import { initialUnoState } from "@/lib/engine/uno";
import { initialMDState } from "@/lib/engine/monopoly-deal";

export async function POST(req: Request) {
  const { game } = (await req.json().catch(() => ({}))) as { game: GameKind };
  if (game !== "uno" && game !== "monopoly-deal") {
    return NextResponse.json({ error: "Unknown game" }, { status: 400 });
  }
  const me = await getPlayer(req);
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const initialState = game === "uno" ? initialUnoState() : initialMDState();
  const room = await createRoom({
    game,
    hostId: me.id,
    hostName: me.name,
    initialState,
  });
  return NextResponse.json({ code: room.code });
}
