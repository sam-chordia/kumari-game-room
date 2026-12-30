"use client";

import { useState } from "react";
import type { RoomSnapshot } from "./room-client";
import type { UnoCard, UnoColor } from "@/lib/engine/uno";

const COLOR_BG: Record<string, string> = {
  red: "bg-gradient-to-br from-rose-500 to-rose-700 text-white",
  yellow: "bg-gradient-to-br from-amber-400 to-amber-600 text-ink-900",
  green: "bg-gradient-to-br from-emerald-500 to-emerald-700 text-white",
  blue: "bg-gradient-to-br from-sky-500 to-sky-700 text-white",
  wild: "bg-gradient-to-br from-ink-700 via-ink-800 to-black text-white",
};

const COLOR_RING: Record<string, string> = {
  red: "ring-rose-400",
  yellow: "ring-amber-300",
  green: "ring-emerald-400",
  blue: "ring-sky-400",
  wild: "ring-accent-amber",
};

function renderValue(v: string) {
  if (v === "skip") return "⊘";
  if (v === "reverse") return "⇄";
  if (v === "draw2") return "+2";
  if (v === "wild") return "✸";
  if (v === "wild4") return "+4";
  return v;
}

function UnoCardFace({
  card, size = "md", glow,
}: {
  card: UnoCard;
  size?: "sm" | "md" | "lg";
  glow?: boolean;
}) {
  const dims =
    size === "lg" ? "w-28 h-40 text-3xl" :
    size === "sm" ? "w-14 h-20 text-lg" :
    "w-20 h-28 text-2xl";
  return (
    <div
      className={`playing-card ${dims} ${COLOR_BG[card.color]} ${
        glow ? `ring-2 ${COLOR_RING[card.color]} ring-offset-2 ring-offset-ink-900` : ""
      }`}
    >
      <div className="absolute top-1.5 left-2 text-[10px] font-bold opacity-80">
        {renderValue(card.value)}
      </div>
      <div className="absolute bottom-1.5 right-2 text-[10px] font-bold opacity-80 rotate-180">
        {renderValue(card.value)}
      </div>
      <div className="font-display">{renderValue(card.value)}</div>
    </div>
  );
}

export default function UnoBoard({
  snap, meId, act,
}: {
  snap: RoomSnapshot;
  meId: string;
  act: (p: any) => Promise<{ ok: boolean; error?: string }>;
}) {
  const v = snap.view as {
    hand: UnoCard[];
    top: UnoCard | null;
    activeColor: UnoColor | null;
    direction: 1 | -1;
    turnPlayerId: string | null;
    mustDraw: number;
    started: boolean;
    winnerId: string | null;
    deckCount: number;
    calledUno: Record<string, boolean>;
  };

  const [error, setError] = useState<string | null>(null);
  const [wildPick, setWildPick] = useState<{ cardId: string } | null>(null);
  const [drew, setDrew] = useState<string | null>(null);

  const myTurn = v.turnPlayerId === meId;
  const winner = snap.players.find((p) => p.id === v.winnerId);
  const activeColor = v.activeColor ?? v.top?.color;

  async function send(payload: any) {
    setError(null);
    const r = await act(payload);
    if (!r.ok) setError(r.error ?? null);
    return r;
  }

  async function onPlay(card: UnoCard) {
    if (card.color === "wild") {
      setWildPick({ cardId: card.id });
      return;
    }
    await send({ type: "play", cardId: card.id });
  }

  if (winner) {
    return (
      <div className="border-gradient rounded-2xl bg-ink-900/60 p-12 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-ink-300">Game over</p>
        <h2 className="font-display text-5xl mt-3 text-accent-amber">
          {winner.name} wins!
        </h2>
        <a
          href="/"
          className="mt-8 inline-block px-6 py-3 rounded-xl bg-accent-amber text-ink-900 font-semibold tracking-wide hover:bg-accent-amber/90"
        >
          Back to lobby
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Table */}
      <div className="border-gradient rounded-2xl bg-ink-900/60 bg-felt p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-ink-300">Turn</p>
            <p className="font-display text-xl text-ink-50">
              {myTurn ? "You're up." : `${snap.players.find((p) => p.id === v.turnPlayerId)?.name}…`}
            </p>
          </div>
          <div className="flex items-center gap-6 text-xs text-ink-300 uppercase tracking-widest">
            <span>Direction {v.direction === 1 ? "→" : "←"}</span>
            {v.mustDraw > 0 && (
              <span className="text-accent-rose">Stacked: +{v.mustDraw}</span>
            )}
            <span>Deck {v.deckCount}</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-8">
          {/* Deck */}
          <button
            disabled={!myTurn}
            onClick={async () => {
              const r = await send({ type: "draw" });
              if (r.ok && v.mustDraw === 0) setDrew(meId);
            }}
            className="playing-card playing-card-back w-20 h-28 disabled:opacity-60 hover:brightness-110"
            title="Draw a card"
          />
          {/* Discard top */}
          {v.top && (
            <div className="relative deal-in">
              <UnoCardFace card={v.top} size="lg" glow />
              {v.top.color === "wild" && activeColor && (
                <div
                  className={`absolute -bottom-2 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full ${COLOR_BG[activeColor]}`}
                >
                  {activeColor}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* My hand */}
      <div className="border-gradient rounded-2xl bg-ink-900/60 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs uppercase tracking-[0.18em] text-ink-300">Your hand</h3>
          <div className="flex gap-2">
            {v.hand.length <= 2 && !v.calledUno[meId] && (
              <button
                onClick={() => send({ type: "callUno" })}
                className="text-xs uppercase tracking-widest bg-accent-rose text-white rounded-full px-3 py-1 hover:bg-accent-rose/90"
              >
                Call UNO!
              </button>
            )}
            {drew && myTurn && (
              <button
                onClick={async () => {
                  setDrew(null);
                  await send({ type: "pass" });
                }}
                className="text-xs uppercase tracking-widest text-ink-300 border border-ink-300/30 rounded-full px-3 py-1 hover:text-ink-100"
              >
                Pass
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 min-h-[8rem]">
          {v.hand.map((c) => (
            <button
              key={c.id}
              disabled={!myTurn}
              onClick={() => onPlay(c)}
              className="card-lift disabled:opacity-80 disabled:cursor-not-allowed"
            >
              <UnoCardFace card={c} />
            </button>
          ))}
        </div>
        {error && <div className="mt-3 text-sm text-accent-rose">{error}</div>}
      </div>

      {wildPick && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-6" onClick={() => setWildPick(null)}>
          <div
            className="border-gradient rounded-2xl bg-ink-900 p-6 max-w-sm w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-2xl text-ink-50 mb-4">Pick a color</h3>
            <div className="grid grid-cols-2 gap-3">
              {(["red", "yellow", "green", "blue"] as UnoColor[]).map((c) => (
                <button
                  key={c}
                  onClick={async () => {
                    const payload = wildPick;
                    setWildPick(null);
                    await send({ type: "play", cardId: payload.cardId, chosenColor: c });
                  }}
                  className={`${COLOR_BG[c]} h-20 rounded-xl font-display text-xl capitalize card-lift`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
