import { cookies, headers } from "next/headers";
import { getSession } from "./auth";

export const PID_COOKIE = "kgr_pid";

export function randomPlayerId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// Resolve the current player. Checks (in order):
//   1. x-player-id / x-player-name headers (set by client via pidFetch)
//   2. ?pid=&name= query params (used by SSE EventSource which can't set headers)
//   3. kgr_pid cookie + session.name (fallback for legacy requests)
// Returns null if not authenticated.
export async function getPlayer(req?: Request): Promise<{ id: string; name: string } | null> {
  const session = await getSession();
  if (!session) return null;

  const h = req?.headers ?? (await headers());
  const hdrPid = h.get("x-player-id");
  const hdrNameRaw = h.get("x-player-name");
  if (hdrPid && isValidPid(hdrPid)) {
    const name = cleanName(hdrNameRaw ? safeDecode(hdrNameRaw) : "") || session.name;
    return { id: hdrPid, name };
  }

  if (req) {
    try {
      const url = new URL(req.url);
      const qPid = url.searchParams.get("pid");
      const qName = url.searchParams.get("name");
      if (qPid && isValidPid(qPid)) {
        const name = cleanName(qName ? safeDecode(qName) : "") || session.name;
        return { id: qPid, name };
      }
    } catch {}
  }

  const jar = await cookies();
  const c = jar.get(PID_COOKIE)?.value;
  if (c && isValidPid(c)) return { id: c, name: session.name };

  return null;
}

function isValidPid(s: string): boolean {
  return /^[A-Za-z0-9-]{6,64}$/.test(s);
}
function safeDecode(s: string): string {
  try { return decodeURIComponent(s); } catch { return s; }
}
function cleanName(s: string): string {
  return s.trim().slice(0, 24);
}
