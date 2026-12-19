import "server-only";

/**
 * Server-side wrappers around the Steam Web API.
 *
 * Keyless endpoints (work without STEAM_API_KEY):
 *   - ISaleFeatureService/GetUserYearInReview   (exact yearly playtime, see lib/yearInReview.ts)
 *   - IStoreBrowseService/GetItems              (names, tags, hashed artwork paths)
 *   - IStoreService/GetTagList                  (tag id -> name)
 *   - steamcommunity.com/profiles/<id>?xml=1    (name + avatar, vanity resolve)
 *
 * Keyed endpoints (need STEAM_API_KEY): owned games, recently played,
 * player summaries. Everything runs server-side so the key never leaves it.
 */

const API_BASE = "https://api.steampowered.com";
const ASSET_BASE = "https://shared.akamai.steamstatic.com/store_item_assets/";

/** Cache lifetimes (seconds). Steam data changes slowly; don't hammer it. */
export const TTL = {
  player: 60 * 30,
  owned: 60 * 10,
  recent: 60 * 5,
  yearInReview: 60 * 60,
  storeItems: 60 * 60 * 24,
  tags: 60 * 60 * 24 * 7,
} as const;

export function hasApiKey(): boolean {
  return Boolean(process.env.STEAM_API_KEY);
}

function getKey(): string {
  const k = process.env.STEAM_API_KEY;
  if (!k) throw new Error("STEAM_API_KEY is not set");
  return k;
}

export class SteamError extends Error {
  constructor(
    message: string,
    public status?: number
  ) {
    super(message);
  }
}

async function fetchJson<T>(url: string, revalidate: number): Promise<T> {
  const res = await fetch(url, {
    next: { revalidate },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    // Never echo the URL: it can contain the API key.
    throw new SteamError(`Steam API responded ${res.status}`, res.status);
  }
  return (await res.json()) as T;
}

async function fetchText(url: string, revalidate: number): Promise<string> {
  const res = await fetch(url, {
    next: { revalidate },
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new SteamError(`Steam responded ${res.status}`, res.status);
  return res.text();
}

/* ------------------------------------------------------------------ */
/* Player                                                              */
/* ------------------------------------------------------------------ */

export type PlayerSummary = {
  steamid: string;
  personaname: string;
  profileurl: string;
  avatarfull: string;
};

export async function getPlayerSummary(steamId: string): Promise<PlayerSummary | null> {
  if (hasApiKey()) {
    try {
      const url = `${API_BASE}/ISteamUser/GetPlayerSummaries/v2/?key=${getKey()}&steamids=${steamId}`;
      const data = await fetchJson<{
        response?: { players?: Partial<PlayerSummary>[] };
      }>(url, TTL.player);
      const p = data.response?.players?.[0];
      if (p?.steamid) {
        return {
          steamid: p.steamid,
          personaname: p.personaname ?? "Player",
          profileurl: p.profileurl ?? "",
          avatarfull: p.avatarfull ?? "",
        };
      }
    } catch {
      // fall through to the keyless XML profile
    }
  }
  return getPlayerFromXml(`https://steamcommunity.com/profiles/${steamId}/?xml=1`);
}

function xmlField(xml: string, tag: string): string | null {
  const m = xml.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`));
  return m ? m[1].trim() : null;
}

async function getPlayerFromXml(url: string): Promise<PlayerSummary | null> {
  try {
    const xml = await fetchText(url, TTL.player);
    const id = xmlField(xml, "steamID64");
    if (!id || !/^\d{17}$/.test(id)) return null;
    return {
      steamid: id,
      personaname: xmlField(xml, "steamID") ?? "Player",
      profileurl: `https://steamcommunity.com/profiles/${id}`,
      avatarfull: xmlField(xml, "avatarFull") ?? "",
    };
  } catch {
    return null;
  }
}

/**
 * Accepts a SteamID64, a /profiles/<id> URL, a /id/<vanity> URL or a bare
 * vanity name, and returns a SteamID64 (or null).
 */
export async function resolveSteamId(input: string): Promise<string | null> {
  const q = input.trim();
  if (!q) return null;
  const direct = q.match(/(?:^|\/profiles\/)(\d{17})(?:\/|$)/);
  if (direct) return direct[1];
  const vanity = q.match(/\/id\/([A-Za-z0-9_-]{2,32})/)?.[1] ?? (/^[A-Za-z0-9_-]{2,32}$/.test(q) ? q : null);
  if (!vanity) return null;
  const p = await getPlayerFromXml(`https://steamcommunity.com/id/${vanity}/?xml=1`);
  return p?.steamid ?? null;
}

/* ------------------------------------------------------------------ */
/* Library (keyed)                                                     */
/* ------------------------------------------------------------------ */

import type { Range } from "./proxy";
export type { Range } from "./proxy";
export { proxied } from "./proxy";

export type SteamGame = {
  appid: number;
  name: string;
  /** minutes */
  playtime_forever: number;
  /** minutes */
  playtime_2weeks?: number;
  /** unix seconds */
  rtime_last_played?: number;
};

type RawGame = {
  appid?: number;
  name?: string;
  playtime_forever?: number;
  playtime_2weeks?: number;
  rtime_last_played?: number;
};

function normalizeGames(games: RawGame[]): SteamGame[] {
  const out: SteamGame[] = [];
  for (const g of games) {
    if (typeof g.appid !== "number") continue;
    out.push({
      appid: g.appid,
      name: g.name ?? `App ${g.appid}`,
      playtime_forever: g.playtime_forever ?? 0,
      playtime_2weeks: g.playtime_2weeks,
      rtime_last_played: g.rtime_last_played,
    });
  }
  return out;
}

export async function getRecentlyPlayed(steamId: string): Promise<SteamGame[]> {
  const url = `${API_BASE}/IPlayerService/GetRecentlyPlayedGames/v1/?key=${getKey()}&steamid=${steamId}&count=100`;
  const data = await fetchJson<{ response?: { games?: RawGame[] } }>(url, TTL.recent);
  return normalizeGames(data.response?.games ?? []);
}

/** Returns [] when the profile's game details are private. */
export async function getOwnedGames(steamId: string): Promise<SteamGame[]> {
  const url =
    `${API_BASE}/IPlayerService/GetOwnedGames/v1/?key=${getKey()}` +
    `&steamid=${steamId}&include_appinfo=1&include_played_free_games=1`;
  const data = await fetchJson<{ response?: { games?: RawGame[] } }>(url, TTL.owned);
  return normalizeGames(data.response?.games ?? []);
}

export type RangeStats = {
  games: (SteamGame & { minutes: number })[];
  totalMinutes: number;
  /** true if the playtime shown is an estimate (derived, not a true range total) */
  approximate: boolean;
  label: string;
};

/**
 * Steam only exposes true 2-week and all-time totals. 7d/1m are estimated
 * from last-played timestamps and marked `approximate`.
 */
export async function getRangeStats(steamId: string, range: Range): Promise<RangeStats> {
  if (range === "2w") {
    const recent = await getRecentlyPlayed(steamId);
    const games = recent
      .map((g) => ({ ...g, minutes: g.playtime_2weeks ?? 0 }))
      .sort((a, b) => b.minutes - a.minutes);
    return { games, totalMinutes: sum(games, (g) => g.minutes), approximate: false, label: "LAST 2 WEEKS" };
  }

  if (range === "all") {
    const owned = await getOwnedGames(steamId);
    const games = owned
      .filter((g) => g.playtime_forever > 0)
      .map((g) => ({ ...g, minutes: g.playtime_forever }))
      .sort((a, b) => b.minutes - a.minutes);
    return { games, totalMinutes: sum(games, (g) => g.minutes), approximate: false, label: "ALL TIME" };
  }

  // 7d / 1m: union of two sources (from #6).
  //  A. GetRecentlyPlayedGames: reliable playtime_2weeks for the last ~14
  //     days. Anything here must appear (halved for 7d).
  //  B. Owned games last launched inside the window but not in A (15-30
  //     days ago). Unknown in-window time, so a 2h placeholder.
  const days = range === "7d" ? 7 : 30;
  const cutoff = Math.floor(Date.now() / 1000) - days * 86_400;
  const [recent, owned] = await Promise.all([getRecentlyPlayed(steamId), getOwnedGames(steamId)]);

  const byApp = new Map<number, SteamGame & { minutes: number }>();
  for (const g of recent) {
    const tw = g.playtime_2weeks ?? 0;
    byApp.set(g.appid, { ...g, minutes: Math.max(1, range === "7d" ? Math.round(tw / 2) : tw) });
  }
  for (const g of owned) {
    if (byApp.has(g.appid) || !g.rtime_last_played || g.rtime_last_played < cutoff || g.playtime_forever <= 0) continue;
    byApp.set(g.appid, { ...g, minutes: Math.min(g.playtime_forever, 120) });
  }
  const games = [...byApp.values()].sort((a, b) => b.minutes - a.minutes);

  return {
    games,
    totalMinutes: sum(games, (g) => g.minutes),
    approximate: true,
    label: range === "7d" ? "LAST 7 DAYS" : "LAST MONTH",
  };
}

/* ------------------------------------------------------------------ */
/* Store metadata (keyless)                                            */
/* ------------------------------------------------------------------ */

export type GameArt = {
  /** 460x215 landscape (store header) */
  header: string;
  /** 600x900 portrait library capsule */
  portrait: string;
  /** 1920x620 library hero (no logo) */
  hero: string;
};

/** Full (non-sale) store price in hundredths of the region's currency. */
export type GamePrice = { hundredths: number; free: boolean };

export type StoreItem = {
  appid: number;
  name: string | null;
  tagids: number[];
  art: GameArt;
  price: GamePrice | null;
};

/** Legacy un-hashed paths. Fine for old games, 404 for many newer ones. */
export function legacyArt(appid: number): GameArt {
  const base = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}`;
  return {
    header: `${base}/header.jpg`,
    portrait: `${base}/library_600x900_2x.jpg`,
    hero: `${base}/library_hero.jpg`,
  };
}

type RawStoreItem = {
  appid?: number;
  id?: number;
  success?: number;
  name?: string;
  is_free?: boolean;
  best_purchase_option?: { final_price_in_cents?: string; original_price_in_cents?: string };
  tagids?: number[];
  assets?: {
    asset_url_format?: string;
    header?: string;
    library_capsule_2x?: string;
    library_capsule?: string;
    library_hero?: string;
  };
};

/**
 * Newer games store artwork under hashed paths
 * (store_item_assets/steam/apps/<appid>/<sha>/header.jpg), so the old
 * `/steam/apps/<appid>/library_600x900.jpg` URLs 404 for them. GetItems
 * returns the exact current filenames. Chunked; each chunk cached a day.
 */
export async function getStoreItems(appids: number[], countryCode = "US"): Promise<Map<number, StoreItem>> {
  const unique = [...new Set(appids)].sort((a, b) => a - b);
  const chunks: number[][] = [];
  for (let i = 0; i < unique.length; i += 50) chunks.push(unique.slice(i, i + 50));

  const results = await Promise.all(
    chunks.map(async (ids) => {
      const input = {
        ids: ids.map((appid) => ({ appid })),
        context: { language: "english", country_code: countryCode, steam_realm: 1 },
        data_request: { include_assets: true, include_tag_count: 8 },
      };
      const url = `${API_BASE}/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`;
      try {
        const data = await fetchJson<{ response?: { store_items?: RawStoreItem[] } }>(url, TTL.storeItems);
        return data.response?.store_items ?? [];
      } catch {
        return [];
      }
    })
  );

  const map = new Map<number, StoreItem>();
  for (const it of results.flat()) {
    const appid = it.appid ?? it.id;
    if (typeof appid !== "number") continue;
    const legacy = legacyArt(appid);
    const a = it.assets;
    const fmt = a?.asset_url_format;
    const asset = (file?: string) => (fmt && file ? ASSET_BASE + fmt.replace("${FILENAME}", file) : null);
    map.set(appid, {
      appid,
      name: it.success === 1 ? (it.name ?? null) : null,
      tagids: it.tagids ?? [],
      price: priceOf(it),
      art: {
        header: asset(a?.header) ?? legacy.header,
        portrait: asset(a?.library_capsule_2x) ?? asset(a?.library_capsule) ?? legacy.portrait,
        hero: asset(a?.library_hero) ?? legacy.hero,
      },
    });
  }
  return map;
}

function priceOf(it: RawStoreItem): GamePrice | null {
  if (it.is_free) return { hundredths: 0, free: true };
  const b = it.best_purchase_option;
  // original_* is only present while discounted; it's the full price.
  const raw = b?.original_price_in_cents ?? b?.final_price_in_cents;
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n > 0 ? { hundredths: n, free: false } : null;
}

export async function getTagNames(): Promise<Map<number, string>> {
  try {
    const data = await fetchJson<{ response?: { tags?: { tagid: number; name: string }[] } }>(
      `${API_BASE}/IStoreService/GetTagList/v1/?language=english`,
      TTL.tags
    );
    return new Map((data.response?.tags ?? []).map((t) => [t.tagid, t.name]));
  } catch {
    return new Map();
  }
}

/* ------------------------------------------------------------------ */

function sum<T>(xs: T[], f: (x: T) => number): number {
  let s = 0;
  for (const x of xs) s += f(x);
  return s;
}

