// Tab-scoped player identity. sessionStorage is per-tab, so each tab gets
// its own id AND its own display name — independent of the shared session
// cookie (which just gates auth). This lets two tabs in the same browser
// play as two different people.

const PID_KEY = "kgr_pid";
const NAME_KEY = "kgr_name";

function rand() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function getClientPlayerId(): string {
  if (typeof window === "undefined") return "";
  let id = window.sessionStorage.getItem(PID_KEY);
  if (!id) {
    id = rand();
    window.sessionStorage.setItem(PID_KEY, id);
  }
  return id;
}

export function setClientName(name: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(NAME_KEY, name);
}

export function getClientName(): string {
  if (typeof window === "undefined") return "";
  return window.sessionStorage.getItem(NAME_KEY) ?? "";
}

export function resetClientPlayer(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(PID_KEY);
  window.sessionStorage.removeItem(NAME_KEY);
}

export async function pidFetch(input: RequestInfo | URL, init?: RequestInit) {
  const pid = getClientPlayerId();
  const name = getClientName();
  const headers = new Headers(init?.headers);
  headers.set("x-player-id", pid);
  if (name) headers.set("x-player-name", encodeURIComponent(name));
  return fetch(input, { ...init, headers });
}
