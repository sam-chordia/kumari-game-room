import { Redis } from "@upstash/redis";

type Store = {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, opts?: { ex?: number }): Promise<unknown>;
};

let client: Store | null = null;

// In-memory fallback for local dev when Upstash env vars aren't set.
// NOT suitable for production (state is lost on server restart and isn't
// shared across function instances).
function memoryStore(): Store {
  const g = globalThis as unknown as { __kgrMem?: Map<string, { v: unknown; exp?: number }> };
  if (!g.__kgrMem) g.__kgrMem = new Map();
  const map = g.__kgrMem;
  return {
    async get<T>(key: string): Promise<T | null> {
      const entry = map.get(key);
      if (!entry) return null;
      if (entry.exp && entry.exp < Date.now()) {
        map.delete(key);
        return null;
      }
      return entry.v as T;
    },
    async set(key: string, value: unknown, opts?: { ex?: number }) {
      map.set(key, {
        v: value,
        exp: opts?.ex ? Date.now() + opts.ex * 1000 : undefined,
      });
      return "OK";
    },
  };
}

export function redis(): Store {
  if (client) return client;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token || url === "https://dummy") {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Upstash Redis env vars missing. Set KV_REST_API_URL and KV_REST_API_TOKEN."
      );
    }
    console.warn("[kgr] Upstash env not set — using in-memory store (dev only).");
    client = memoryStore();
    return client;
  }
  client = new Redis({ url, token }) as unknown as Store;
  return client;
}
