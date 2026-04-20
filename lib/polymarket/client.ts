import type { ClosedPosition, Profile } from "./types";

const GAMMA_BASE = "https://gamma-api.polymarket.com";
const DATA_BASE = "https://data-api.polymarket.com";
const PAGE_SIZE = 200;
const MAX_PAGES = 25; // Cloudflare Workers free tier subrequest budget guard

async function getJSON<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    signal,
    headers: { accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Polymarket request failed: ${res.status} ${res.statusText} (${url})`);
  }
  return (await res.json()) as T;
}

export async function getProfile(address: string, signal?: AbortSignal): Promise<Profile> {
  const url = `${GAMMA_BASE}/public-profile?${new URLSearchParams({ address })}`;
  const profile = await getJSON<Profile>(url, signal);
  if (!profile?.proxyWallet || profile.proxyWallet.trim() === "") {
    throw new Error(`Wallet ${address} not found on Polymarket`);
  }
  return profile;
}

export async function getAllClosedPositions(
  address: string,
  signal?: AbortSignal,
): Promise<ClosedPosition[]> {
  const all: ClosedPosition[] = [];

  for (let page = 0; page < MAX_PAGES; page++) {
    const offset = page * PAGE_SIZE;
    const params = new URLSearchParams({
      user: address,
      offset: String(offset),
      limit: String(PAGE_SIZE),
      sortBy: "TIMESTAMP",
      sortDirection: "ASC",
    });
    const url = `${DATA_BASE}/closed-positions?${params}`;
    const rows = await getJSON<ClosedPosition[]>(url, signal);
    all.push(...rows);
    if (rows.length < PAGE_SIZE) {
      return all;
    }
  }

  // Hit the safety cap; return what we have rather than spinning forever.
  return all;
}
