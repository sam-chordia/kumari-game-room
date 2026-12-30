"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { pidFetch } from "@/lib/client-player";

export default function LobbyActions() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length !== 4) {
      setError("Codes are 4 characters");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await pidFetch(`/api/rooms/${trimmed}/join`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to join");
      router.push(`/room/${trimmed}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={join}
      className="border-gradient rounded-2xl bg-ink-900/60 p-6 flex flex-col md:flex-row gap-4 items-stretch md:items-center"
    >
      <div className="flex-1">
        <label className="block text-xs uppercase tracking-[0.18em] text-ink-300 mb-2">
          Room code
        </label>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="e.g. 7K3P"
          maxLength={4}
          className="w-full bg-ink-900/60 border border-ink-300/15 rounded-xl px-4 py-3 text-2xl font-display tracking-[0.3em] text-center uppercase outline-none focus:border-accent-amber/60"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="px-6 py-3 rounded-xl bg-accent-amber text-ink-900 font-semibold tracking-wide hover:bg-accent-amber/90 disabled:opacity-60"
      >
        {loading ? "Joining…" : "Join room"}
      </button>
      {error && <div className="text-sm text-accent-rose">{error}</div>}
    </form>
  );
}
