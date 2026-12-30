import { getRoom } from "@/lib/rooms";
import { getPlayer } from "@/lib/player";
import { viewForPlayer } from "@/lib/engine/uno";
import { mdViewForPlayer } from "@/lib/engine/monopoly-deal";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function render(room: Awaited<ReturnType<typeof getRoom>>, playerId: string) {
  if (!room) return null;
  const view =
    room.game === "uno"
      ? viewForPlayer(room, playerId)
      : mdViewForPlayer(room, playerId);
  return {
    code: room.code,
    game: room.game,
    hostId: room.hostId,
    status: room.status,
    players: room.players,
    version: room.version,
    log: room.log.slice(-20),
    winnerId: room.winnerId ?? null,
    view,
    me: playerId,
  };
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const me = await getPlayer(req);
  if (!me) return new Response("Not signed in", { status: 401 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let lastVersion = -1;
      let closed = false;
      const send = (data: unknown) => {
        if (closed) return;
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      const tick = async () => {
        if (closed) return;
        try {
          const room = await getRoom(code);
          if (!room) {
            send({ error: "Room not found" });
            controller.close();
            closed = true;
            return;
          }
          if (room.version !== lastVersion) {
            lastVersion = room.version;
            send(render(room, me.id));
          }
        } catch {
          // swallow and keep ticking
        }
      };

      await tick();
      const interval = setInterval(tick, 700);
      const heartbeat = setInterval(() => {
        if (closed) return;
        controller.enqueue(encoder.encode(`: ping\n\n`));
      }, 15000);

      const timeout = setTimeout(() => {
        clearInterval(interval);
        clearInterval(heartbeat);
        if (!closed) {
          closed = true;
          controller.close();
        }
      }, 270000);

      const abort = () => {
        clearInterval(interval);
        clearInterval(heartbeat);
        clearTimeout(timeout);
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {}
        }
      };
      req.signal?.addEventListener?.("abort", abort);
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
    },
  });
}
