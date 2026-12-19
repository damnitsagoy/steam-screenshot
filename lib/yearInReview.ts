import "server-only";
import {
  TTL,
  getOwnedGames,
  getPlayerSummary,
  getStoreItems,
  getTagNames,
  hasApiKey,
  legacyArt,
} from "./steam";
import type { WrappedBase, WrappedGame } from "./wrapped";

/**
 * Steam Replay's own data, from the public
 * ISaleFeatureService/GetUserYearInReview endpoint (no API key needed).
 *
 * It only answers when the user's Replay is public; otherwise the response
 * is `{"response":{}}`. Shape, as observed in Dec 2026:
 *
 * stats.playtime_stats
 *   total_stats          { total_playtime_seconds, total_sessions, *_playtime_percentagex100 }
 *   games[≤10]           top 10 with exact seconds, streaks, rtime_first_played
 *   months[12]           { rtime_month, appid: [{ appid, stats{total_playtime_seconds,total_sessions}, rtime_first_played }] }
 *   game_summary[]       every game: new_this_year, rtime_release_date, percentagex100 (no seconds)
 *   playtime_streak      { longest_consecutive_days, rtime_start }
 * stats.summary_stats    { total_achievements, total_rare_achievements }
 *
 * Summing months[].appid[] gives exact yearly seconds for *every* game,
 * not only the top 10 (verified: the month sums equal total_playtime_seconds).
 */

type Stats = {
  total_playtime_seconds?: number;
  total_sessions?: number;
  deck_playtime_percentagex100?: number;
  controller_playtime_percentagex100?: number;
};

type RawYIR = {
  response?: {
    stats?: {
      year?: number;
      playtime_stats?: {
        total_stats?: Stats;
        games?: {
          appid: number;
          stats?: Stats;
          playtime_streak?: { longest_consecutive_days?: number };
          rtime_first_played?: number;
        }[];
        months?: {
          rtime_month?: number;
          appid?: { appid: number; stats?: Stats; rtime_first_played?: number }[];
        }[];
        game_summary?: {
          appid: number;
          new_this_year?: boolean;
          rtime_release_date?: number;
          total_playtime_percentagex100?: number;
          total_sessions?: number;
          rtime_first_played_lifetime?: number;
        }[];
        playtime_streak?: { longest_consecutive_days?: number };
      };
      summary_stats?: { total_achievements?: number; total_rare_achievements?: number };
    };
  };
};

export type LoadResult =
  | { ok: true; base: WrappedBase }
  | { ok: false; reason: "no-profile" | "private" };

export function defaultYear(now = new Date()): number {
  // Steam Replay for year Y opens mid-December of Y.
  const y = now.getUTCFullYear();
  return now.getUTCMonth() === 11 && now.getUTCDate() >= 15 ? y : y - 1;
}

async function fetchYearInReview(steamid: string, year: number): Promise<RawYIR | null> {
  const url = `https://api.steampowered.com/ISaleFeatureService/GetUserYearInReview/v1/?steamid=${steamid}&year=${year}`;
  try {
    const res = await fetch(url, { next: { revalidate: TTL.yearInReview }, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return null;
    return (await res.json()) as RawYIR;
  } catch {
    return null;
  }
}

export async function loadWrapped(steamid: string, year: number, region = "US"): Promise<LoadResult> {
  const [player, yir, tagNames] = await Promise.all([
    getPlayerSummary(steamid),
    fetchYearInReview(steamid, year),
    getTagNames(),
  ]);
  if (!player) return { ok: false, reason: "no-profile" };

  const pt = yir?.response?.stats?.playtime_stats;
  let base: WrappedBase | null = null;

  if (pt?.game_summary?.length) {
    base = await fromReplay(steamid, year, player, yir!, tagNames, region);
  } else if (hasApiKey()) {
    base = await fromLibrary(steamid, year, player, tagNames, region);
  }
  if (!base || base.games.length === 0) return { ok: false, reason: "private" };
  return { ok: true, base };
}

async function fromReplay(
  steamid: string,
  year: number,
  player: { personaname: string; avatarfull: string },
  yir: RawYIR,
  tagNames: Map<number, string>,
  region: string
): Promise<WrappedBase> {
  const s = yir.response!.stats!;
  const pt = s.playtime_stats!;
  const totalSeconds = pt.total_stats?.total_playtime_seconds ?? 0;

  // Exact per-game seconds, sessions, monthly split and first launch.
  const perGame = new Map<
    number,
    { seconds: number; sessions: number; months: number[]; monthSessions: number[]; monthFirst: (number | null)[]; first: number | null }
  >();
  (pt.months ?? []).forEach((m, idx) => {
    const monthIndex = m.rtime_month ? new Date(m.rtime_month * 1000).getUTCMonth() : idx;
    for (const g of m.appid ?? []) {
      const e = perGame.get(g.appid) ?? {
        seconds: 0,
        sessions: 0,
        months: new Array(12).fill(0),
        monthSessions: new Array(12).fill(0),
        monthFirst: new Array(12).fill(null),
        first: null,
      };
      const sec = g.stats?.total_playtime_seconds ?? 0;
      e.seconds += sec;
      e.sessions += g.stats?.total_sessions ?? 0;
      e.months[monthIndex] += sec;
      e.monthSessions[monthIndex] += g.stats?.total_sessions ?? 0;
      if (g.rtime_first_played) e.monthFirst[monthIndex] = Math.min(e.monthFirst[monthIndex] ?? Infinity, g.rtime_first_played);
      if (g.rtime_first_played && (e.first === null || g.rtime_first_played < e.first)) e.first = g.rtime_first_played;
      perGame.set(g.appid, e);
    }
  });
  const top = new Map((pt.games ?? []).map((g) => [g.appid, g]));

  const summary = pt.game_summary ?? [];
  const store = await getStoreItems(summary.map((g) => g.appid), region);

  const games: WrappedGame[] = summary.map((g) => {
    const exact = perGame.get(g.appid);
    const t = top.get(g.appid);
    const it = store.get(g.appid);
    const seconds =
      exact?.seconds ??
      t?.stats?.total_playtime_seconds ??
      Math.round(((g.total_playtime_percentagex100 ?? 0) / 10000) * totalSeconds);
    return {
      appid: g.appid,
      name: it?.name ?? `App ${g.appid}`,
      seconds,
      sessions: exact?.sessions ?? g.total_sessions ?? null,
      firstPlayed: exact?.first ?? t?.rtime_first_played ?? null,
      newThisYear: Boolean(g.new_this_year),
      releaseDate: g.rtime_release_date ?? null,
      months: exact?.months ?? null,
      monthSessions: exact?.monthSessions ?? null,
      monthFirst: exact?.monthFirst ?? null,
      streakDays: t?.playtime_streak?.longest_consecutive_days ?? null,
      tagids: it?.tagids ?? [],
      art: it?.art ?? legacyArt(g.appid),
      price: it?.price ?? null,
    };
  });

  return {
    steamid,
    year,
    source: "replay",
    windowLabel: `Jan 1 – Dec 14, ${year}`,
    player: { name: player.personaname, avatar: player.avatarfull },
    games,
    stats: {
      streakDays: pt.playtime_streak?.longest_consecutive_days ?? null,
      achievements: s.summary_stats?.total_achievements ?? null,
      rareAchievements: s.summary_stats?.total_rare_achievements ?? null,
      deckPct: pct100(pt.total_stats?.deck_playtime_percentagex100),
      controllerPct: pct100(pt.total_stats?.controller_playtime_percentagex100),
    },
    tagNames: pickTags(tagNames, games),
    region,
  };
}

/**
 * Fallback when the Replay is private: games from the library that were
 * last launched inside the year. Steam gives no yearly hours here, so
 * the lifetime total is a placeholder the user can correct per game.
 */
async function fromLibrary(
  steamid: string,
  year: number,
  player: { personaname: string; avatarfull: string },
  tagNames: Map<number, string>,
  region: string
): Promise<WrappedBase | null> {
  const owned = await getOwnedGames(steamid).catch(() => []);
  const from = Date.UTC(year, 0, 1) / 1000;
  const to = Date.UTC(year + 1, 0, 1) / 1000;
  const played = owned.filter((g) => (g.rtime_last_played ?? 0) >= from && (g.rtime_last_played ?? 0) < to);
  if (!played.length) return null;
  const store = await getStoreItems(played.map((g) => g.appid), region);

  const games: WrappedGame[] = played.map((g) => {
    const it = store.get(g.appid);
    return {
      appid: g.appid,
      name: it?.name ?? g.name,
      seconds: null,
      lifetimeMinutes: g.playtime_forever,
      sessions: null,
      firstPlayed: null,
      newThisYear: false,
      releaseDate: null,
      months: null,
      monthSessions: null,
      monthFirst: null,
      streakDays: null,
      tagids: it?.tagids ?? [],
      art: it?.art ?? legacyArt(g.appid),
      price: it?.price ?? null,
    };
  });

  return {
    steamid,
    year,
    source: "library",
    windowLabel: `Played in ${year}`,
    player: { name: player.personaname, avatar: player.avatarfull },
    games,
    stats: { streakDays: null, achievements: null, rareAchievements: null, deckPct: null, controllerPct: null },
    tagNames: pickTags(tagNames, games),
    region,
  };
}

function pct100(x?: number): number | null {
  return typeof x === "number" ? x / 100 : null;
}

/** Only ship the tag names the client can actually use. */
function pickTags(all: Map<number, string>, games: WrappedGame[]): Record<number, string> {
  const out: Record<number, string> = {};
  for (const g of games) for (const t of g.tagids.slice(0, 6)) {
    const n = all.get(t);
    if (n) out[t] = n;
  }
  return out;
}
