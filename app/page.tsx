import { getSession } from "@/lib/auth";
import ClientCreateTile from "./client-create-tile";
import LobbyActions from "./lobby-actions";
import SignOutButton from "./sign-out-button";
import Greeting from "./greeting";

export default async function HomePage() {
  const session = await getSession();
  const name = session?.name ?? "Guest";

  return (
    <main className="min-h-screen px-6 py-10 max-w-6xl mx-auto">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-ink-300">
            Kumari Game Room
          </p>
          <h1 className="font-display text-4xl md:text-5xl mt-1 text-ink-50">
            Good evening, <Greeting fallback={name} />.
          </h1>
        </div>
        <SignOutButton />
      </header>

      <section className="mt-12">
        <h2 className="font-display text-2xl text-ink-100 mb-5 italic">
          Pick a table
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <ClientCreateTile
            kind="uno"
            title="UNO"
            tagline="Match colors, stack +2s, call UNO."
            accent="bg-accent-rose/20 text-accent-rose"
            icon={<UnoIcon />}
          />
          <ClientCreateTile
            kind="monopoly-deal"
            title="Monopoly Deal"
            tagline="Collect three complete property sets to win."
            accent="bg-accent-jade/20 text-accent-jade"
            icon={<MDIcon />}
          />
          <ExternalTile
            href="https://krillion.com"
            title="Krillion"
            tagline="Open the Krillion site in a new tab."
            accent="bg-accent-sky/20 text-accent-sky"
            icon={<KrillionIcon />}
          />
        </div>
      </section>

      <section className="mt-14">
        <h2 className="font-display text-2xl text-ink-100 mb-5 italic">
          Join a room
        </h2>
        <LobbyActions />
        <p className="text-xs text-ink-300/70 mt-3 italic">
          Testing with yourself? Open a second tab — each tab is its own seat at the table.
        </p>
      </section>

      <footer className="mt-20 text-center text-xs text-ink-300/60">
        Est. {new Date().getFullYear()} · private parlor
      </footer>
    </main>
  );
}

function ExternalTile({ href, title, tagline, icon, accent }: {
  href: string; title: string; tagline: string; icon: React.ReactNode; accent: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="card-lift border-gradient rounded-2xl bg-ink-900/60 p-6 flex flex-col gap-4 h-full"
    >
      <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${accent}`}>
        {icon}
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-2xl text-ink-50">{title}</h3>
          <span className="text-[10px] uppercase tracking-widest text-ink-300 border border-ink-300/30 rounded-full px-2 py-0.5">
            External
          </span>
        </div>
        <p className="text-sm text-ink-200 mt-1">{tagline}</p>
      </div>
      <div className="text-xs uppercase tracking-widest text-ink-300">
        Open ↗
      </div>
    </a>
  );
}

function UnoIcon() {
  return (
    <svg viewBox="0 0 48 48" width="28" height="28" fill="currentColor">
      <rect x="6" y="10" width="14" height="22" rx="3" transform="rotate(-10 13 21)" />
      <rect x="18" y="12" width="14" height="22" rx="3" opacity="0.75" />
      <rect x="28" y="10" width="14" height="22" rx="3" transform="rotate(10 35 21)" opacity="0.55" />
    </svg>
  );
}
function MDIcon() {
  return (
    <svg viewBox="0 0 48 48" width="28" height="28" fill="currentColor">
      <circle cx="24" cy="24" r="14" opacity="0.2" />
      <text x="24" y="30" textAnchor="middle" fontSize="20" fontWeight="700" fill="currentColor">$</text>
    </svg>
  );
}
function KrillionIcon() {
  return (
    <svg viewBox="0 0 48 48" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M12 8 L12 40" />
      <path d="M12 24 L30 8" />
      <path d="M12 24 L36 40" />
    </svg>
  );
}
