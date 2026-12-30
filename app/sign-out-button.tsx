"use client";

import { useRouter } from "next/navigation";
import { resetClientPlayer } from "@/lib/client-player";

export default function SignOutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch("/api/logout", { method: "POST" });
        resetClientPlayer();
        router.push("/login");
        router.refresh();
      }}
      className="text-xs uppercase tracking-widest text-ink-300 hover:text-ink-100 transition border border-ink-300/30 rounded-full px-3 py-1.5"
    >
      Sign out / switch
    </button>
  );
}
