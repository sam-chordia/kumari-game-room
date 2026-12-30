"use client";

import { useState } from "react";
import type { RoomSnapshot } from "./room-client";
import type { MDColor, MDCard, MDAction, PlayerBoard } from "@/lib/engine/monopoly-deal";
import { SET_SIZE, RENT } from "@/lib/engine/monopoly-deal";

// ----- palette ------------------------------------------------------------

const COLOR_BAR: Record<MDColor, string> = {
  brown: "bg-amber-900",
  lightblue: "bg-sky-300",
  pink: "bg-pink-400",
  orange: "bg-orange-500",
  red: "bg-red-600",
  yellow: "bg-yellow-400",
  green: "bg-emerald-600",
  blue: "bg-blue-700",
  railroad: "bg-ink-900",
  utility: "bg-slate-300",
};
// Full-card color + readable text pair for the whole property card face.
const COLOR_FACE: Record<MDColor, string> = {
  brown:     "bg-gradient-to-br from-amber-700 to-amber-950 text-amber-50",
  lightblue: "bg-gradient-to-br from-sky-200 to-sky-400 text-sky-950",
  pink:      "bg-gradient-to-br from-pink-300 to-pink-500 text-pink-950",
  orange:    "bg-gradient-to-br from-orange-400 to-orange-600 text-orange-50",
  red:       "bg-gradient-to-br from-red-500 to-red-700 text-red-50",
  yellow:    "bg-gradient-to-br from-yellow-300 to-yellow-500 text-yellow-950",
  green:     "bg-gradient-to-br from-emerald-500 to-emerald-700 text-emerald-50",
  blue:      "bg-gradient-to-br from-blue-600 to-blue-800 text-blue-50",
  railroad:  "bg-gradient-to-br from-ink-700 to-ink-900 text-amber-100",
  utility:   "bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900",
};
const COLOR_TEXT: Record<MDColor, string> = {
  brown: "text-amber-900",
  lightblue: "text-sky-700",
  pink: "text-pink-700",
  orange: "text-orange-700",
  red: "text-red-700",
  yellow: "text-yellow-700",
  green: "text-emerald-800",
  blue: "text-blue-800",
  railroad: "text-ink-900",
  utility: "text-slate-700",
};
const COLOR_LABEL: Record<MDColor, string> = {
  brown: "Brown", lightblue: "Light Blue", pink: "Pink", orange: "Orange",
  red: "Red", yellow: "Yellow", green: "Green", blue: "Blue",
  railroad: "Railroad", utility: "Utility",
};

const ACTION_BLURB: Record<MDAction["name"], string> = {
  "pass-go": "Draw 2 extra cards.",
  "its-my-birthday": "Each player gives you $2M.",
  "debt-collector": "Charge one player $5M.",
  "double-the-rent": "Double your next rent (play with a rent card).",
  "rent-wild": "Collect rent from one player, any color you own.",
  "rent": "Collect rent of a listed color from everyone.",
  "just-say-no": "Cancel an action played against you.",
  "house": "Add to a complete set for +$3M rent.",
  "hotel": "Add to a house for +$4M rent.",
  "sly-deal": "Steal 1 property from any set (not completed).",
  "forced-deal": "Swap 1 property with another player.",
  "deal-breaker": "Steal a complete property set.",
};

// ----- card ---------------------------------------------------------------

// Real Monopoly Deal money denomination colors.
const MONEY_COLORS: Record<number, { bg: string; ink: string }> = {
  1:  { bg: "#e8d8b0", ink: "#3b2e14" }, // beige/tan
  2:  { bg: "#f4b8ac", ink: "#4a1c15" }, // salmon pink
  3:  { bg: "#f5e36b", ink: "#423803" }, // yellow
  4:  { bg: "#9ad59b", ink: "#0f3a16" }, // green
  5:  { bg: "#c7acd6", ink: "#2b1247" }, // lavender
  10: { bg: "#f0ad8b", ink: "#4a1c05" }, // peach/orange
};

// Fill color used in the colored band of a property card.
const PROP_BAND_HEX: Record<MDColor, string> = {
  brown:     "#8b5a2b",
  lightblue: "#aedfff",
  pink:      "#ff7cae",
  orange:    "#ff9c42",
  red:       "#e84848",
  yellow:    "#ffd84a",
  green:     "#2fa561",
  blue:      "#2c6fc6",
  railroad:  "#111111",
  utility:   "#e0e0e0",
};
const PROP_BAND_TEXT: Record<MDColor, string> = {
  brown: "text-white",
  lightblue: "text-sky-950",
  pink: "text-pink-950",
  orange: "text-orange-950",
  red: "text-white",
  yellow: "text-yellow-950",
  green: "text-white",
  blue: "text-white",
  railroad: "text-amber-100",
  utility: "text-slate-900",
};

function PropertySetBar({ color }: { color: MDColor }) {
  const n = SET_SIZE[color];
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: n }).map((_, i) => (
        <div
          key={i}
          className="w-2 h-1 rounded-sm"
          style={{ backgroundColor: PROP_BAND_HEX[color] }}
        />
      ))}
    </div>
  );
}

function CardFace({ c }: { c: MDCard }) {
  if (c.kind === "money") {
    const m = MONEY_COLORS[c.value] ?? MONEY_COLORS[1];
    return (
      <div
        className="w-full h-full rounded-md overflow-hidden flex flex-col relative ring-1 ring-black/10"
        style={{ backgroundColor: m.bg, color: m.ink }}
      >
        {/* Small M$X top-left */}
        <div className="absolute top-1 left-1.5 text-[8px] font-black">M${c.value}</div>
        {/* Dark circle with value top-right */}
        <div
          className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-black"
          style={{ backgroundColor: m.ink, color: m.bg }}
        >
          M${c.value}
        </div>
        {/* Big centered M$XM in a dark circle */}
        <div className="flex-1 flex items-center justify-center">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center ring-[3px]"
            style={{ borderColor: m.ink, color: m.ink, boxShadow: `inset 0 0 0 2px ${m.ink}` }}
          >
            <div className="font-display font-black text-[22px] leading-none tracking-tight">
              M${c.value}<span className="text-[16px]">M</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (c.kind === "property") {
    const hex = PROP_BAND_HEX[c.color];
    const bandText = PROP_BAND_TEXT[c.color];
    const rentRows = RENT[c.color];
    const upperName = c.name
      .replace(" Ave", " Avenue")
      .replace(" Pl", " Place")
      .replace(" RR", " Railroad")
      .replace(" Co.", " Company")
      .toUpperCase();
    return (
      <div className="w-full h-full rounded-md overflow-hidden flex flex-col relative bg-white text-ink-900 ring-1 ring-ink-200">
        {/* Top row: M$ circle + colored name band */}
        <div className="flex items-stretch gap-1 p-1">
          {/* M$X "coin" */}
          <div className="relative flex-none w-7 h-7 rounded-full bg-white ring-1 ring-ink-300 flex items-center justify-center">
            <div
              className="absolute top-0 left-0 right-0 h-[6px] rounded-t-full"
              style={{ backgroundColor: hex }}
            />
            <span className="text-[8px] font-black leading-none relative">
              M${c.value}
            </span>
          </div>
          {/* Property-name band */}
          <div
            className={`flex-1 flex items-center justify-center px-1 rounded-sm ${bandText}`}
            style={{ backgroundColor: hex }}
          >
            <div className="text-center text-[8px] font-black leading-[1.05] tracking-tight uppercase">
              {upperName}
            </div>
          </div>
        </div>

        {/* Rent schedule */}
        <div className="flex-1 flex flex-col px-1.5 pb-1 pt-0.5">
          <div className="text-[6px] text-ink-500 leading-tight mb-0.5">
            (No. of properties
            <br />owned in set)
          </div>
          <div className="text-right text-[11px] font-black -mt-3 pr-0.5 text-ink-900">
            RENT
          </div>
          <div className="flex-1 flex flex-col justify-around mt-0.5">
            {rentRows.map((r, i) => {
              const isFull = i === rentRows.length - 1;
              return (
                <div key={i} className="flex items-center gap-1 text-[8px] text-ink-900">
                  {/* numbered box */}
                  <div
                    className="w-3.5 h-3.5 rounded-[2px] border border-ink-700 flex items-center justify-center font-black bg-white"
                    style={{ borderColor: hex }}
                  >
                    {i + 1}
                  </div>
                  {isFull && (
                    <span className="text-[6px] font-bold tracking-wide">FULL SET.</span>
                  )}
                  <span className="ml-auto font-black">M${r}M</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (c.kind === "property-wild") {
    const two = c.colors.length === 2;
    return (
      <div className="w-full h-full rounded-md overflow-hidden flex flex-col relative bg-white text-ink-900">
        <div className="flex items-center justify-between px-1.5 py-1">
          <span className="text-[9px] font-black">
            {c.value > 0 ? `$${c.value}M` : "—"}
          </span>
          <span className="text-[7px] font-black uppercase tracking-wider text-ink-500">
            Wild
          </span>
        </div>
        <div className="flex-1 relative">
          {two ? (
            <div className="absolute inset-0 flex">
              <div className="flex-1" style={{ backgroundColor: PROP_BAND_HEX[c.colors[0]] }} />
              <div className="flex-1" style={{ backgroundColor: PROP_BAND_HEX[c.colors[1]] }} />
            </div>
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background:
                  "conic-gradient(from 0deg, #e84848, #ff9c42, #ffd84a, #2fa561, #2c6fc6, #ff7cae, #8b5a2b, #111, #aedfff, #e0e0e0, #e84848)",
              }}
            />
          )}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-[10px] font-black uppercase bg-white/85 rounded px-1.5 py-0.5 leading-tight">
              {two
                ? `${COLOR_LABEL[c.colors[0]]} / ${COLOR_LABEL[c.colors[1]]}`
                : "Any color"}
            </div>
          </div>
        </div>
        <div className="px-1.5 py-1 bg-ink-50 border-t border-ink-200/60 text-[7px] text-ink-600 text-center font-semibold uppercase tracking-wider">
          Property Wild
        </div>
      </div>
    );
  }

  // action
  const bigName =
    c.name === "pass-go" ? "PASS GO" :
    c.name === "its-my-birthday" ? "IT'S MY BIRTHDAY" :
    c.name === "debt-collector" ? "DEBT COLLECTOR" :
    c.name === "double-the-rent" ? "DOUBLE THE RENT" :
    c.name === "rent-wild" ? "RENT" :
    c.name === "rent" ? "RENT" :
    c.name === "just-say-no" ? "JUST SAY NO!" :
    c.name === "house" ? "HOUSE" :
    c.name === "hotel" ? "HOTEL" :
    c.name === "sly-deal" ? "SLY DEAL" :
    c.name === "forced-deal" ? "FORCED DEAL" :
    "DEAL BREAKER";
  return (
    <div className="w-full h-full rounded-md overflow-hidden flex flex-col relative bg-[#e9f0f6] text-ink-900 ring-1 ring-black/10">
      {/* Top: M$X coin + "ACTION CARD" banner */}
      <div className="flex items-stretch gap-1 p-1">
        <div className="relative flex-none w-7 h-7 rounded-full bg-white ring-1 ring-ink-300 flex items-center justify-center">
          <div className="absolute top-0 left-0 right-0 h-[6px] rounded-t-full bg-ink-900" />
          <span className="text-[8px] font-black leading-none relative">M${c.value}</span>
        </div>
        <div className="flex-1 bg-white ring-1 ring-ink-300 rounded-sm flex items-center justify-center">
          <span className="text-[8px] font-black uppercase tracking-[0.15em]">Action Card</span>
        </div>
      </div>

      {/* Center: big action name */}
      <div className="flex-1 flex items-center justify-center px-1.5">
        <div className="text-center font-black leading-[0.95] tracking-tight"
             style={{ fontSize: bigName.length > 12 ? 12 : 16 }}>
          {bigName}
        </div>
      </div>

      {/* Bottom: description */}
      <div className="px-1.5 pb-1 text-[7px] leading-snug text-ink-700 text-center font-medium">
        {ACTION_BLURB[c.name]}
      </div>
    </div>
  );
}

// ----- main ---------------------------------------------------------------

export default function MDBoard({
  snap, meId, act,
}: {
  snap: RoomSnapshot;
  meId: string;
  act: (p: any) => Promise<{ ok: boolean; error?: string }>;
}) {
  const v = snap.view as {
    hand: MDCard[];
    handCounts: Record<string, number>;
    boards: Record<string, PlayerBoard>;
    turnPlayerId: string | null;
    playedThisTurn: number;
    drawnThisTurn: boolean;
    deckCount: number;
    started: boolean;
    winnerId: string | null;
  };
  const opponents = snap.players.filter((p) => p.id !== meId);
  const myTurn = v.turnPlayerId === meId;
  const [error, setError] = useState<string | null>(null);
  const [selectingColor, setSelectingColor] = useState<{
    cardId: string;
    colors: MDColor[];
    kind: "property" | "action";
  } | null>(null);
  const [discardMode, setDiscardMode] = useState(false);
  const [discardSelection, setDiscardSelection] = useState<string[]>([]);
  const [hovering, setHovering] = useState<string | null>(null);

  const winner = snap.players.find((p) => p.id === v.winnerId);

  async function send(payload: any) {
    setError(null);
    const r = await act(payload);
    if (!r.ok) setError(r.error ?? null);
    return r;
  }

  if (winner) {
    return (
      <div className="rounded-3xl bg-gradient-to-br from-emerald-200 to-emerald-400 p-12 text-center text-ink-900 shadow-card">
        <p className="text-xs uppercase tracking-[0.3em] text-emerald-900/70">Game over</p>
        <h2 className="font-display text-5xl mt-3 text-emerald-950">{winner.name} wins!</h2>
        <a
          href="/"
          className="mt-8 inline-block px-6 py-3 rounded-xl bg-ink-900 text-amber-200 font-semibold tracking-wide hover:bg-ink-800"
        >
          Back to lobby
        </a>
      </div>
    );
  }

  async function playCard(c: MDCard) {
    if (!myTurn) return;
    if (c.kind === "money") {
      await send({ type: "play-money", cardId: c.id });
      return;
    }
    if (c.kind === "property") {
      await send({ type: "play-property", cardId: c.id });
      return;
    }
    if (c.kind === "property-wild") {
      setSelectingColor({ cardId: c.id, colors: c.colors, kind: "property" });
      return;
    }
    if (c.kind === "action") {
      const needsColor =
        c.name === "rent" || c.name === "rent-wild" ||
        c.name === "house" || c.name === "hotel";
      if (needsColor) {
        const all = Object.keys(COLOR_BAR) as MDColor[];
        setSelectingColor({
          cardId: c.id,
          colors: c.name === "rent-wild" ? all : (c.colors ?? all),
          kind: "action",
        });
        return;
      }
      if (c.name === "debt-collector") {
        const others = snap.players.filter((p) => p.id !== meId);
        const choice = window.prompt(
          "Who to collect $5M from? Enter one of: " + others.map((p) => p.name).join(", ")
        );
        const target = others.find((p) => p.name.toLowerCase() === (choice ?? "").toLowerCase());
        if (!target) return;
        await send({ type: "play-action", cardId: c.id, targetId: target.id });
        return;
      }
      await send({ type: "play-action", cardId: c.id });
    }
  }

  // Fan geometry — each card pivots around a virtual point far below the
  // hand so rotating them produces a true arc instead of scattering.
  const handCount = v.hand.length;
  const FAN_PIVOT = 520;               // px below the card that is the pivot
  const perCard = handCount <= 5 ? 9 : handCount <= 8 ? 7 : 5;
  const fanSpread = (handCount - 1) * perCard;
  const fanStart = -fanSpread / 2;
  const fanStep = perCard;

  return (
    <div className="rounded-3xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 p-5 md:p-6 shadow-card relative overflow-hidden">
      {/* Decorative felt */}
      <div
        className="absolute inset-0 pointer-events-none opacity-30"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at top, rgba(255,255,255,0.3), transparent 60%), radial-gradient(ellipse at bottom, rgba(0,0,0,0.25), transparent 55%)",
        }}
      />
      <div className="relative z-10">
        {/* Opponents — across the table */}
        {opponents.length > 0 && (
          <div className="grid gap-3 mb-4"
               style={{ gridTemplateColumns: `repeat(${Math.min(opponents.length, 4)}, minmax(0, 1fr))` }}>
            {opponents.map((p) => (
              <OpponentCard
                key={p.id}
                name={p.name}
                connected={p.connected}
                isTurn={p.id === v.turnPlayerId}
                handCount={v.handCounts[p.id] ?? 0}
                bankTotal={(v.boards[p.id]?.bank ?? []).reduce((s, m) => s + m.value, 0)}
                setsComplete={countComplete(v.boards[p.id])}
              />
            ))}
          </div>
        )}

        {/* Turn bar */}
        <div className="bg-white/90 rounded-2xl px-5 py-4 flex items-center justify-between text-ink-900 shadow-soft">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-ink-500">Turn</p>
            <p className="font-display text-xl">
              {myTurn
                ? "You're up."
                : `${snap.players.find((p) => p.id === v.turnPlayerId)?.name}…`}
            </p>
            <p className="text-xs text-ink-500 mt-0.5">
              Played {v.playedThisTurn}/3 · Deck {v.deckCount}
            </p>
          </div>
          {myTurn && (
            <div className="flex gap-2 flex-wrap justify-end">
              {!v.drawnThisTurn && (
                <button
                  onClick={() => send({ type: "draw" })}
                  className="px-4 py-2 rounded-lg bg-amber-400 text-ink-900 font-semibold hover:bg-amber-300 shadow"
                >
                  Draw 2
                </button>
              )}
              <button
                onClick={() => {
                  setDiscardMode((d) => !d);
                  setDiscardSelection([]);
                }}
                className={`px-4 py-2 rounded-lg font-semibold ${
                  discardMode
                    ? "bg-rose-500 text-white"
                    : "border border-ink-300 text-ink-700 hover:bg-ink-100"
                }`}
              >
                {discardMode ? "Cancel" : "Discard"}
              </button>
              <button
                onClick={async () => {
                  if (discardSelection.length > 0) {
                    await send({ type: "discard", cardIds: discardSelection });
                    setDiscardSelection([]);
                    setDiscardMode(false);
                  }
                  await send({ type: "end-turn" });
                }}
                className="px-4 py-2 rounded-lg bg-ink-900 text-amber-200 font-semibold hover:bg-ink-800"
              >
                End turn
              </button>
            </div>
          )}
        </div>

        {/* Boards */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {snap.players.map((p) => (
            <PlayerPanel
              key={p.id}
              name={p.name}
              isMe={p.id === meId}
              isTurn={p.id === v.turnPlayerId}
              board={v.boards[p.id]}
            />
          ))}
        </div>

        {/* Hand — fanned */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-2 text-white/90">
            <h3 className="text-xs uppercase tracking-[0.18em]">
              Your hand ({v.hand.length})
            </h3>
            {discardMode && (
              <p className="text-xs text-amber-200">
                Tap cards to add to discard; end turn to confirm.
              </p>
            )}
          </div>
          <div
            className="relative mx-auto select-none"
            style={{ height: 210, maxWidth: 820 }}
          >
            {v.hand.length === 0 && (
              <p className="text-center text-white/70 italic text-sm pt-20">
                No cards — draw to start your turn.
              </p>
            )}
            {v.hand.map((c, i) => {
              const CARD_W = 108;
              const CARD_H = 156;
              const rot = fanStart + fanStep * i;
              const picked = discardSelection.includes(c.id);
              const isHover = hovering === c.id;
              const disabled = !myTurn || (!v.drawnThisTurn && !discardMode);
              const z = isHover ? 999 : i;
              return (
                <div
                  key={c.id}
                  style={{
                    position: "absolute",
                    left: `calc(50% - ${CARD_W / 2}px)`,
                    bottom: 20,
                    width: CARD_W,
                    height: CARD_H,
                    transform: `rotate(${isHover ? 0 : rot}deg)`,
                    transformOrigin: `${CARD_W / 2}px ${FAN_PIVOT}px`,
                    zIndex: z,
                    transition: "transform 220ms cubic-bezier(.2,.8,.2,1)",
                  }}
                >
                  <button
                    onMouseEnter={() => setHovering(c.id)}
                    onMouseLeave={() =>
                      setHovering((h) => (h === c.id ? null : h))
                    }
                    onFocus={() => setHovering(c.id)}
                    onBlur={() =>
                      setHovering((h) => (h === c.id ? null : h))
                    }
                    onClick={() => {
                      if (discardMode) {
                        setDiscardSelection((s) =>
                          s.includes(c.id) ? s.filter((x) => x !== c.id) : [...s, c.id]
                        );
                        return;
                      }
                      playCard(c);
                    }}
                    disabled={disabled}
                    style={{
                      transform: isHover ? "translateY(-30px) scale(1.12)" : "none",
                      transformOrigin: "center center",
                      transition:
                        "transform 200ms cubic-bezier(.2,.8,.2,1), filter 180ms",
                      filter: picked ? "brightness(0.65) saturate(0.6)" : "none",
                      padding: 0,
                    }}
                    className="block w-full h-full p-0 rounded-xl overflow-hidden shadow-[0_10px_22px_-8px_rgba(0,0,0,0.55)] ring-1 ring-black/10 bg-white relative disabled:cursor-not-allowed"
                  >
                    <CardFace c={c} />
                    {picked && (
                      <div className="absolute inset-0 rounded-xl ring-2 ring-rose-500 bg-rose-500/20 flex items-center justify-center">
                        <span className="text-rose-600 text-xs font-bold uppercase tracking-widest bg-white rounded-full px-2 py-0.5">
                          Discard
                        </span>
                      </div>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
          {error && (
            <div className="mt-3 text-sm text-rose-200 bg-rose-900/30 border border-rose-400/30 rounded-lg px-3 py-2">
              {error}
            </div>
          )}
        </div>
      </div>

      {selectingColor && (
        <ColorPicker
          colors={selectingColor.colors}
          onCancel={() => setSelectingColor(null)}
          onPick={async (color) => {
            const sel = selectingColor;
            setSelectingColor(null);
            if (sel.kind === "property") {
              await send({ type: "play-property", cardId: sel.cardId, color });
            } else {
              await send({ type: "play-action", cardId: sel.cardId, color });
            }
          }}
        />
      )}
    </div>
  );
}

function OpponentCard({
  name, connected, isTurn, handCount, bankTotal, setsComplete,
}: {
  name: string; connected: boolean; isTurn: boolean;
  handCount: number; bankTotal: number; setsComplete: number;
}) {
  // Render up to 7 face-down cards fanned
  const shown = Math.min(handCount, 7);
  const spread = Math.min(handCount * 6, 30);
  const start = -spread / 2;
  const step = shown > 1 ? spread / (shown - 1) : 0;
  return (
    <div
      className={`rounded-2xl bg-ink-900/85 text-ink-50 p-3 shadow-soft border ${
        isTurn ? "border-amber-400 ring-2 ring-amber-400/60" : "border-white/10"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full flex-none ${
              connected ? "bg-emerald-400" : "bg-ink-400/50"
            }`}
          />
          <div className="font-display text-lg truncate">{name}</div>
          {isTurn && (
            <span className="text-[10px] uppercase tracking-widest text-amber-300 flex-none">
              ● turn
            </span>
          )}
        </div>
        <div className="text-[10px] uppercase tracking-widest text-ink-300">
          {setsComplete} / 3 sets
        </div>
      </div>

      <div className="relative h-20 mt-1">
        {Array.from({ length: shown }).map((_, i) => {
          const rot = start + step * i;
          const leftPct = shown > 1 ? (i / (shown - 1)) * 100 : 50;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `${leftPct}%`,
                top: 10,
                transform: `translate(-50%, 0) rotate(${rot}deg)`,
                transformOrigin: "top center",
                zIndex: i,
              }}
              className="w-10 h-16 rounded-md bg-gradient-to-br from-rose-600 to-rose-800 ring-1 ring-black/40 shadow-md"
            >
              <div className="absolute inset-1 rounded-sm border border-amber-200/30" />
              <div className="absolute inset-0 flex items-center justify-center text-amber-200/80 text-sm font-display">
                M
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-1 flex items-center justify-between text-[11px] text-ink-300">
        <span>🂠 {handCount} cards</span>
        <span>Bank ${bankTotal}M</span>
      </div>
    </div>
  );
}

function countComplete(board: PlayerBoard | undefined): number {
  if (!board) return 0;
  let n = 0;
  for (const color of Object.keys(board.sets) as MDColor[]) {
    const pile = board.sets[color] ?? [];
    if (pile.length >= SET_SIZE[color]) n++;
  }
  return n;
}

function PlayerPanel({
  name, isMe, isTurn, board,
}: {
  name: string; isMe: boolean; isTurn: boolean; board: PlayerBoard | undefined;
}) {
  if (!board) return null;
  const sets = Object.entries(board.sets) as [MDColor, any[]][];
  const bankTotal = board.bank.reduce((s, m) => s + m.value, 0);
  return (
    <div
      className={`rounded-2xl p-3 bg-white/95 text-ink-900 shadow-soft ${
        isTurn ? "ring-2 ring-amber-400" : ""
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-display text-lg">
          {name} {isMe && <span className="text-ink-500 text-sm">(you)</span>}
          {isTurn && <span className="ml-2 text-xs uppercase tracking-widest text-amber-600">● playing</span>}
        </h4>
        <span className="text-xs text-ink-500">Bank ${bankTotal}M</span>
      </div>
      <div className="space-y-1.5">
        {sets.length === 0 && (
          <p className="text-xs text-ink-400 italic">no properties yet</p>
        )}
        {sets.map(([color, pile]) => {
          const needed = SET_SIZE[color];
          const complete = pile.length >= needed;
          return (
            <div key={color} className="flex items-center gap-2">
              <div className={`${COLOR_BAR[color]} h-4 w-14 rounded-sm`} />
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${COLOR_TEXT[color]}`}>
                {COLOR_LABEL[color]}
              </span>
              <span className={`text-xs ml-auto ${complete ? "text-emerald-700 font-bold" : "text-ink-500"}`}>
                {pile.length}/{needed} {complete && "✓"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ColorPicker({
  colors, onPick, onCancel,
}: {
  colors: MDColor[];
  onPick: (c: MDColor) => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-6" onClick={onCancel}>
      <div
        className="rounded-2xl bg-white p-6 max-w-md w-full text-ink-900"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-2xl mb-4">Pick a color</h3>
        <div className="grid grid-cols-3 gap-2">
          {colors.map((c) => (
            <button
              key={c}
              onClick={() => onPick(c)}
              className="rounded-xl overflow-hidden card-lift text-left"
            >
              <div className={`${COLOR_BAR[c]} h-6`} />
              <div className="px-3 py-2 bg-ink-50">
                <div className={`text-sm font-semibold ${COLOR_TEXT[c]}`}>{COLOR_LABEL[c]}</div>
                <div className="text-[10px] text-ink-500">Set of {SET_SIZE[c]}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
