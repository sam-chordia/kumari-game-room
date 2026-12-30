"use client";

import { useEffect, useRef, useState } from "react";
import UnoBoard from "./uno-board";
import MDBoard from "./md-board";
import { getClientPlayerId, getClientName, setClientName, pidFetch } from "@/lib/client-player";

export type RoomSnapshot = {
  code: string;
  game: "uno" | "monopoly-deal";
  hostId: string;
  status: "waiting" | "playing" | "ended";
  players: { id: string; name: string; seat: number; connected: boolean }[];
  version: number;
  log: { t: number; text: string }[];
  winnerId: string | null;
  view: any;
  me: string;
  error?: string;
};

export default function RoomClient({
  code, name,
}: {
  code: string;
  name: string;
}) {
  const [pid, setPid] = useState<string>("");
  const [tabName, setTabName] = useState<string>(name);
  const [snap, setSnap] = useState<RoomSnapshot | null>(null);
  const [connectError, setConnectError] = useState<string | null>(null);
  const esRef = useRef<EventSource | null>(null);

  // Initialize tab-scoped player id after mount, then join the room.
  useEffect(() => {
    const id = getClientPlayerId();
    setPid(id);
    const stored = getClientName();
    if (!stored && name) setClientName(name);
    setTabName(stored || name);
    pidFetch(`/api/rooms/${code}/join`, { method: "POST" })
      .then(async (r) => {
        if (!r.ok) {
          const data = await r.json().catch(() => ({}));
          setConnectError(data.error ?? "Could not join room");
        }
      })
      .catch(() => setConnectError("Could not reach the server"));
  }, [code]);

  // Open the SSE stream (using ?pid= since EventSource can't set headers).
  useEffect(() => {
    if (!pid) return;
    let cancelled = false;
    function connect() {
      const nameParam = encodeURIComponent(tabName || "");
      const es = new EventSource(
        `/api/rooms/${code}/stream?pid=${encodeURIComponent(pid)}&name=${nameParam}`
      );
      esRef.current = es;
      es.onmessage = (ev) => {
        if (cancelled) return;
        try {
          const data = JSON.parse(ev.data);
          if (data.error) {
            setConnectError(data.error);
            return;
          }
          setSnap(data);
        } catch {}
      };
      es.onerror = () => {
        es.close();
        if (cancelled) return;
        setTimeout(connect, 1000);
      };
    }
    connect();
    return () => {
      cancelled = true;
      esRef.current?.close();
    };
  }, [code, pid, tabName]);

  async function act(payload: any) {
    const res = await pidFetch(`/api/rooms/${code}/action`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { ok: false, error: data.error ?? "Illegal move" };
    }
    return { ok: true as const };
  }

  if (connectError) {
    return (
      <main className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center">
          <h1 className="font-display text-3xl text-ink-50 mb-3">{connectError}</h1>
          <a href="/" className="text-accent-amber hover:underline">Back to lobby</a>
        </div>
      </main>
    );
  }

  if (!snap) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-ink-300 text-sm">Shuffling the deck…</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 md:px-8 py-6 max-w-7xl mx-auto">
      <RoomHeader snap={snap} name={tabName || name} />
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
        <div>
          {snap.status === "waiting" ? (
            <WaitingRoom snap={snap} meId={snap.me} act={act} />
          ) : snap.game === "uno" ? (
            <UnoBoard snap={snap} meId={snap.me} act={act} />
          ) : (
            <MDBoard snap={snap} meId={snap.me} act={act} />
          )}
        </div>
        <aside className="space-y-4">
          <PlayersList snap={snap} />
          <EventLog log={snap.log} />
        </aside>
      </div>
    </main>
  );
}

function RoomHeader({ snap, name }: { snap: RoomSnapshot; name: string }) {
  return (
    <header className="flex items-center justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-ink-300">
          {snap.game === "uno" ? "UNO" : "Monopoly Deal"}
        </p>
        <div className="flex items-baseline gap-4 mt-1">
          <h1 className="font-display text-4xl text-ink-50">Room</h1>
          <code className="font-display text-4xl tracking-[0.3em] text-accent-amber">
            {snap.code}
          </code>
        </div>
        <p className="text-xs text-ink-300 mt-1">
          You are <span className="text-ink-100">{name}</span>
        </p>
      </div>
      <div className="flex items-center gap-3">
        <CopyLink code={snap.code} />
        <a href="/" className="text-xs uppercase tracking-widest text-ink-300 hover:text-ink-100">
          Leave
        </a>
      </div>
    </header>
  );
}

function CopyLink({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(
          typeof window !== "undefined" ? `${window.location.origin}/room/${code}` : code
        );
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="text-xs uppercase tracking-widest text-ink-300 hover:text-ink-100 border border-ink-300/30 rounded-full px-3 py-1.5"
    >
      {copied ? "Copied ✓" : "Share link"}
    </button>
  );
}

function PlayersList({ snap }: { snap: RoomSnapshot }) {
  const turnId = snap.view?.turnPlayerId;
  return (
    <div className="border-gradient rounded-2xl bg-ink-900/60 p-4">
      <h3 className="text-xs uppercase tracking-[0.18em] text-ink-300 mb-3">
        At the table ({snap.players.length})
      </h3>
      <ul className="space-y-2">
        {snap.players.map((p) => {
          const isTurn = p.id === turnId;
          const isMe = p.id === snap.me;
          const isHost = p.id === snap.hostId;
          return (
            <li
              key={p.id}
              className={`flex items-center justify-between rounded-lg px-3 py-2 ${
                isTurn ? "bg-accent-amber/15 ring-1 ring-accent-amber/40" : "bg-ink-800/40"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full flex-none ${
                    p.connected ? "bg-accent-jade" : "bg-ink-400/50"
                  }`}
                />
                <span className="truncate text-sm text-ink-100">
                  {p.name}
                  {isMe && <span className="text-ink-300"> (you)</span>}
                </span>
                {isHost && (
                  <span className="text-[9px] uppercase tracking-widest text-accent-amber">
                    host
                  </span>
                )}
              </div>
              {snap.view?.handCounts?.[p.id] !== undefined && (
                <span className="text-xs text-ink-300 tabular-nums">
                  {snap.view.handCounts[p.id]} 🂠
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function EventLog({ log }: { log: { t: number; text: string }[] }) {
  return (
    <div className="border-gradient rounded-2xl bg-ink-900/60 p-4">
      <h3 className="text-xs uppercase tracking-[0.18em] text-ink-300 mb-3">
        Table talk
      </h3>
      <ul className="space-y-1.5 max-h-80 overflow-y-auto text-sm text-ink-200">
        {log.slice().reverse().map((e, i) => (
          <li key={i} className="text-xs leading-relaxed">
            <span className="text-ink-400 mr-2 tabular-nums">
              {new Date(e.t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
            {e.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

function WaitingRoom({
  snap, meId, act,
}: {
  snap: RoomSnapshot;
  meId: string;
  act: (p: any) => Promise<{ ok: boolean; error?: string }>;
}) {
  const isHost = snap.hostId === meId;
  const canStart = isHost && snap.players.length >= 2;
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="border-gradient rounded-2xl bg-ink-900/60 p-10 text-center">
      <h2 className="font-display text-3xl text-ink-50 italic">
        Waiting for players…
      </h2>
      <p className="text-ink-200 mt-2">
        Share the room code <span className="font-display tracking-[0.3em] text-accent-amber">{snap.code}</span> with friends.
      </p>
      <div className="mt-8 flex flex-col items-center gap-3">
        {isHost ? (
          <button
            disabled={!canStart}
            onClick={async () => {
              const r = await act({ type: "start" });
              if (!r.ok) setError(r.error ?? null);
            }}
            className="px-8 py-3 rounded-xl bg-accent-amber text-ink-900 font-semibold tracking-wide disabled:opacity-50 disabled:cursor-not-allowed hover:bg-accent-amber/90"
          >
            {snap.players.length < 2 ? "Need 2+ players" : "Deal the cards"}
          </button>
        ) : (
          <p className="text-sm text-ink-300">Waiting for the host to start…</p>
        )}
        {error && <div className="text-sm text-accent-rose">{error}</div>}
      </div>
    </div>
  );
}
