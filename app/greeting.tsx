"use client";

import { useEffect, useState } from "react";
import { getClientName, setClientName } from "@/lib/client-player";

export default function Greeting({ fallback }: { fallback: string }) {
  const [name, setName] = useState(fallback);
  useEffect(() => {
    const stored = getClientName();
    if (stored) {
      setName(stored);
    } else if (fallback) {
      setClientName(fallback);
    }
  }, [fallback]);
  return <span className="text-accent-amber">{name}</span>;
}
