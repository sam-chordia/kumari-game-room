"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { pidFetch } from "@/lib/client-player";

export default function ClientCreateTile({
  kind, title, tagline, icon, accent,
}: {
  kind: "uno" | "monopoly-deal";
  title: string;
  tagline: string;
  icon: React.ReactNode;
  accent: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setLoading(true);
    setError(null);
    try {
      const res = await pidFetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ game: kind }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      router.push(`/room/${data.code}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={create}
      disabled={loading}
      className="card-lift border-gradient rounded-2xl bg-ink-900/60 p-6 flex flex-col gap-4 text-left w-full h-full disabled:opacity-70"
    >
      <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${accent}`}>
        {icon}
      </div>
      <div className="flex-1">
        <h3 className="font-display text-2xl text-ink-50">{title}</h3>
        <p className="text-sm text-ink-200 mt-1">{tagline}</p>
      </div>
      <div className="text-xs uppercase tracking-widest text-ink-300">
        {loading ? "Dealing…" : "Open a new table →"}
      </div>
      {error && <div className="text-xs text-accent-rose">{error}</div>}
    </button>
  );
}
