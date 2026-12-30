"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setClientName, resetClientPlayer } from "@/lib/client-player";

export default function LoginPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      // Tab-scoped identity: this tab becomes "name", regardless of any
      // other tabs in the same browser.
      resetClientPlayer();
      setClientName(name.trim());
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-3 mb-6">
            <SuitGlyph />
          </div>
          <h1 className="font-display text-5xl tracking-tight text-ink-50">
            Kumari Game Room
          </h1>
          <p className="mt-3 text-ink-200 italic font-display">
            A private parlor for card nights.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="border-gradient rounded-2xl bg-ink-900/60 backdrop-blur-sm p-8 shadow-card space-y-5"
        >
          <Field label="Your name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sambu Boom Ba"
              autoFocus
              className="input"
              maxLength={24}
            />
          </Field>
          <Field label="House password">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input"
            />
          </Field>

          {error && (
            <div className="text-sm text-accent-rose bg-accent-rose/10 border border-accent-rose/30 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-accent-amber text-ink-900 font-semibold tracking-wide hover:bg-accent-amber/90 transition disabled:opacity-60"
          >
            {loading ? "Opening the door…" : "Enter the parlor"}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-ink-300/70">
          Invite-only. Ask the host for the password.
        </p>
      </div>

      <style>{`
        .input {
          width: 100%;
          background: rgba(13, 11, 7, 0.6);
          border: 1px solid rgba(214, 209, 191, 0.15);
          border-radius: 10px;
          padding: 10px 14px;
          color: #f6f5f1;
          outline: none;
          transition: border-color .15s, box-shadow .15s;
        }
        .input:focus {
          border-color: rgba(234,182,97,0.6);
          box-shadow: 0 0 0 3px rgba(234,182,97,0.15);
        }
      `}</style>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-[0.18em] text-ink-300 mb-2">
        {label}
      </span>
      {children}
    </label>
  );
}

function SuitGlyph() {
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" className="text-accent-amber">
      <g fill="currentColor">
        <path d="M14 10 L18 6 L22 10 L18 14 Z" opacity="0.9" />
        <path d="M34 42 L38 38 L42 42 L38 46 Z" opacity="0.9" />
        <circle cx="28" cy="28" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.6" />
        <path d="M28 20 L32 28 L28 36 L24 28 Z" />
      </g>
    </svg>
  );
}
