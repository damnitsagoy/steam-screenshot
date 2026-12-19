/**
 * Shared (client + server) model for the yearly Wrapped.
 *
 *   server: lib/yearInReview.ts builds a WrappedBase from Steam
 *   client: the studio keeps the user's Edits and calls derive(base, edits)
 *           to get the WrappedView every card renders from.
 *
 * Keeping derive() pure means hiding a game, overriding hours or adding a
 * custom game re-ranks everything (totals, months, genres, status) at once.
 */

export type GameArt = { header: string; portrait: string; hero: string };

export type WrappedGame = {
  /** Steam appid. Custom games use negative ids. */
  appid: number;
  name: string;
  /** Exact playtime in the year (seconds), or null when Steam didn't say. */
  seconds: number | null;
  /** Lifetime minutes, only used as a placeholder in library mode. */
  lifetimeMinutes?: number;
  sessions: number | null;
  /** unix seconds: first launch inside the year */
  firstPlayed: number | null;
  newThisYear: boolean;
  releaseDate: number | null;
  /** 12 entries, seconds per month */
  months: number[] | null;
  /** 12 entries, sessions per month */
  monthSessions: number[] | null;
  /** 12 entries, first launch inside each month (unix seconds) */
  monthFirst: (number | null)[] | null;
  streakDays: number | null;
  tagids: number[];
  art: GameArt | null;
  /** Full store price today (not what the user paid). null = unknown */
  price: { hundredths: number; free: boolean } | null;
};

export type WrappedBase = {
  steamid: string;
  year: number;
  /** replay = Steam's own yearly data (exact). library = owned games fallback. */
  source: "replay" | "library";
  windowLabel: string;
  player: { name: string; avatar: string };
  games: WrappedGame[];
  stats: {
    streakDays: number | null;
    achievements: number | null;
    rareAchievements: number | null;
    deckPct: number | null;
    controllerPct: number | null;
  };
  tagNames: Record<number, string>;
  /** store region the prices are in, see lib/currency.ts */
  region: string;
};

export type CustomGame = { id: number; name: string; hours: number };

export type PaletteKey = "loud" | "ink" | "steam";

export type Edits = {
  v: 1;
  hidden: number[];
  /** appid -> hours */
  hours: Record<string, number>;
  custom: CustomGame[];
  name?: string;
  palette?: PaletteKey;
  /** "year" | "q1".."q4" | "m1".."m12" */
  period?: string;
};

export const EMPTY_EDITS: Edits = { v: 1, hidden: [], hours: {}, custom: [] };

export type RankedGame = WrappedGame & {
  hours: number;
  /** share of total hours, 0..1 */
  share: number;
  /** hours came from lifetime placeholder, not the year */
  estimated: boolean;
  custom: boolean;
};

export type Status = {
  key: string;
  title: string;
  line: string;
  /** the number that earned it, preformatted */
  proof: string;
};

export type WrappedView = {
  year: number;
  name: string;
  avatar: string;
  source: WrappedBase["source"];
  windowLabel: string;
  games: RankedGame[];
  totalHours: number;
  totalSessions: number | null;
  months: number[] | null;
  busiestMonth: number | null;
  topTags: string[];
  intro: RankedGame | null;
  newGames: number;
  streakDays: number | null;
  achievements: number | null;
  status: Status;
  estimated: boolean;
  palette: PaletteKey;
  region: string;
  period: Period;
};

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/* ------------------------------------------------------------------ */
/* periods: the whole year, a quarter or a single month                */
/* ------------------------------------------------------------------ */

export type Period = {
  key: string;
  /** month indexes, inclusive */
  from: number;
  to: number;
  full: boolean;
  /** "2026", "Q3 2026", "October 2026" */
  label: string;
  /** "year", "Q3", "October": reads as "Your October started with" */
  name: string;
  /** "year" | "quarter" | "month" */
  noun: string;
  /** compact form for marks and file names: "2026", "2026-q3", "2026-10" */
  mark: string;
  window: string;
};

export function periodOf(key: string | undefined, base: WrappedBase): Period {
  const y = base.year;
  const full: Period = {
    key: "year", from: 0, to: 11, full: true, label: String(y), name: "year", noun: "year", mark: String(y), window: base.windowLabel,
  };
  if (!key || key === "year" || base.source !== "replay") return full;
  const m = key.match(/^([mq])(\d{1,2})$/);
  if (!m) return full;
  const n = Number(m[2]);
  // Steam Replay stops at Dec 14.
  const lastDay = (month: number) => (month === 11 ? 14 : new Date(Date.UTC(y, month + 1, 0)).getUTCDate());
  if (m[1] === "m" && n >= 1 && n <= 12) {
    const i = n - 1;
    return {
      key, from: i, to: i, full: false,
      label: `${MONTH_NAMES[i]} ${y}`, name: MONTH_NAMES[i], noun: "month",
      mark: `${y}-${String(n).padStart(2, "0")}`,
      window: `${MONTHS[i]} 1 – ${MONTHS[i]} ${lastDay(i)}, ${y}`,
    };
  }
  if (m[1] === "q" && n >= 1 && n <= 4) {
    const from = (n - 1) * 3;
    const to = from + 2;
    return {
      key, from, to, full: false,
      label: `Q${n} ${y}`, name: `Q${n}`, noun: "quarter",
      mark: `${y}-q${n}`,
      window: `${MONTHS[from]} 1 – ${MONTHS[to]} ${lastDay(to)}, ${y}`,
    };
  }
  return full;
}

/** Periods that have any playtime, for the picker. */
export function availablePeriods(base: WrappedBase): { key: string; short: string; hasData: boolean }[] {
  const out = [{ key: "year", short: "Full year", hasData: true }];
  if (base.source !== "replay") return out;
  const monthTotals = new Array(12).fill(0);
  for (const g of base.games) g.months?.forEach((s, i) => (monthTotals[i] += s));
  for (let q = 1; q <= 4; q++) {
    const has = monthTotals.slice((q - 1) * 3, q * 3).some((s) => s > 0);
    out.push({ key: `q${q}`, short: `Q${q}`, hasData: has });
  }
  monthTotals.forEach((s, i) => out.push({ key: `m${i + 1}`, short: MONTHS[i], hasData: s > 0 }));
  return out;
}

export function derive(base: WrappedBase, edits: Edits): WrappedView {
  const hidden = new Set(edits.hidden);

  const period = periodOf(edits.period, base);
  const sumRange = (xs: number[]) => xs.slice(period.from, period.to + 1).reduce((a, b) => a + b, 0);

  const ranked: RankedGame[] = [];
  for (const g of base.games) {
    if (hidden.has(g.appid)) continue;
    const override = edits.hours[String(g.appid)];
    const hasOverride = typeof override === "number" && override >= 0;
    let hours: number;
    let estimated = false;
    let sessions = g.sessions;
    let firstPlayed = g.firstPlayed;

    if (!period.full) {
      // A month or quarter: only Steam's monthly split can say this.
      if (!g.months || !g.seconds) continue;
      const secs = sumRange(g.months);
      if (secs <= 0) continue;
      // A yearly override scales this game's months proportionally.
      const scale = hasOverride ? override / (g.seconds / 3600) : 1;
      hours = (secs / 3600) * scale;
      sessions = g.monthSessions ? sumRange(g.monthSessions) : null;
      const firsts = (g.monthFirst ?? []).slice(period.from, period.to + 1).filter((x): x is number => x !== null);
      firstPlayed = firsts.length ? Math.min(...firsts) : null;
    } else if (hasOverride) hours = override;
    else if (g.seconds !== null) hours = g.seconds / 3600;
    else {
      hours = (g.lifetimeMinutes ?? 0) / 60;
      estimated = true;
    }
    // Per-game streaks are only known for the whole year.
    const streakDays = period.full ? g.streakDays : null;
    ranked.push({ ...g, hours, sessions, firstPlayed, streakDays, share: 0, estimated, custom: false });
  }
  // Custom games have no monthly split, so they only count for the full year.
  for (const c of period.full ? edits.custom : []) {
    if (hidden.has(c.id)) continue;
    ranked.push({
      appid: c.id,
      name: c.name || "Untitled game",
      seconds: null,
      sessions: null,
      firstPlayed: null,
      newThisYear: false,
      releaseDate: null,
      months: null,
      monthSessions: null,
      monthFirst: null,
      streakDays: null,
      tagids: [],
      art: null,
      price: null,
      hours: Math.max(0, c.hours),
      share: 0,
      estimated: false,
      custom: true,
    });
  }

  const games = ranked.filter((g) => g.hours > 0.05).sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name));
  const totalHours = games.reduce((s, g) => s + g.hours, 0);
  for (const g of games) g.share = totalHours > 0 ? g.hours / totalHours : 0;

  // Sessions only make sense when every included game reports them.
  const withSessions = games.filter((g) => g.sessions !== null);
  const totalSessions = withSessions.length ? withSessions.reduce((s, g) => s + (g.sessions ?? 0), 0) : null;

  // Monthly hours, rebuilt from the kept games. A manual hours override
  // scales that game's months so the chart still adds up.
  let months: number[] | null = null;
  if (base.source === "replay" && period.full) {
    months = new Array(12).fill(0);
    for (const g of games) {
      if (!g.months || g.seconds === null || g.seconds <= 0) continue;
      const scale = g.hours / (g.seconds / 3600);
      g.months.forEach((s, i) => (months![i] += (s / 3600) * scale));
    }
  }
  let busiestMonth: number | null = null;
  if (months && months.some((m) => m > 0)) busiestMonth = months.indexOf(Math.max(...months));

  // Genres: each game's store tags, weighted by its hours and by tag order.
  const tagScore = new Map<number, number>();
  for (const g of games) {
    g.tagids.slice(0, 6).forEach((t, i) => {
      if (!base.tagNames[t]) return;
      tagScore.set(t, (tagScore.get(t) ?? 0) + g.hours * (1 - i * 0.12));
    });
  }
  const topTags = [...tagScore.entries()]
    .sort((a, b) => b[1] - a[1])
    .filter(([t]) => !GENERIC_TAGS.has(base.tagNames[t]))
    .slice(0, 3)
    .map(([t]) => base.tagNames[t]);

  const intro =
    games
      .filter((g) => g.firstPlayed !== null)
      .sort((a, b) => (a.firstPlayed ?? 0) - (b.firstPlayed ?? 0))[0] ?? null;

  const view: WrappedView = {
    year: base.year,
    name: edits.name?.trim() || base.player.name,
    avatar: base.player.avatar,
    source: base.source,
    windowLabel: period.window,
    games,
    totalHours,
    totalSessions,
    months,
    busiestMonth,
    topTags,
    intro,
    newGames: games.filter((g) => g.newThisYear).length,
    // Steam only gives these for the whole year.
    streakDays: period.full ? base.stats.streakDays : null,
    achievements: period.full ? base.stats.achievements : null,
    status: { key: "", title: "", line: "", proof: "" },
    estimated: games.some((g) => g.estimated),
    palette: edits.palette ?? "loud",
    region: base.region,
    period,
  };
  view.status = pickStatus(view);
  return view;
}

/** Tags too broad to say anything about someone's taste. */
const GENERIC_TAGS = new Set([
  "Singleplayer",
  "Multiplayer",
  "Indie",
  "Action",
  "Adventure",
  "Casual",
  "Early Access",
  "Free to Play",
  "Great Soundtrack",
  "Atmospheric",
  "Co-op",
  "Online Co-Op",
  "PvP",
  "PvE",
  "3D",
  "2D",
  "Colorful",
  "Controller",
  "Full controller support",
]);

/**
 * Six player statuses, like Wrapped's listening statuses. Each one has a
 * metric and the bar that earns it; the status with the highest
 * metric/bar ratio wins, so everyone gets exactly one.
 */
function pickStatus(v: WrappedView): Status {
  const g = v.games;
  const top = g[0];
  const hoursPerSession = v.totalSessions ? v.totalHours / v.totalSessions : 0;
  const newShare = g.filter((x) => x.newThisYear).reduce((s, x) => s + x.share, 0);
  const yearStart = Date.UTC(v.year, 0, 1) / 1000;
  const classicShare = g
    .filter((x) => x.releaseDate !== null && x.releaseDate < yearStart - 7 * 365 * 86400)
    .reduce((s, x) => s + x.share, 0);
  const meaningful = g.filter((x) => x.hours >= 1).length;

  const candidates: (Status & { score: number })[] = [
    {
      key: "main",
      title: "The Main Character",
      line: "One world got almost all of you this year.",
      proof: top ? `${pct(top.share)} of your hours went to ${top.name}` : "",
      score: (top?.share ?? 0) / 0.45,
    },
    {
      key: "marathon",
      title: "The Marathoner",
      line: "You don't do quick sessions. You do evenings.",
      proof: `${round1(hoursPerSession)}h per session on average`,
      score: hoursPerSession / 2.5,
    },
    {
      key: "fresh",
      title: "The Fresh Spawn",
      line: "Most of your time went to games you'd never touched before.",
      proof: `${pct(newShare)} of your time on games new to you`,
      score: newShare / 0.55,
    },
    {
      key: "archivist",
      title: "The Archivist",
      line: "Old games, still on rotation. Taste doesn't expire.",
      proof: `${pct(classicShare)} of your time on games 7+ years old`,
      score: classicShare / 0.4,
    },
    {
      key: "sampler",
      title: "The Sampler",
      line: "A little bit of everything. Commitment is optional.",
      proof: `${meaningful} games played for an hour or more`,
      score: (meaningful / 14) * (top && top.share < 0.3 ? 1 : 0.6),
    },
    {
      key: "daily",
      title: "The Daily Driver",
      line: "Same time tomorrow? Always.",
      proof: v.streakDays ? `${v.streakDays}-day streak` : "",
      score: (v.streakDays ?? 0) / 35,
    },
  ];
  candidates.sort((a, b) => b.score - a.score);
  const { score: _score, ...best } = candidates[0];
  return best;
}

/* ------------------------------------------------------------------ */
/* formatting                                                          */
/* ------------------------------------------------------------------ */

export function fmtHours(h: number): string {
  if (h >= 100) return Math.round(h).toLocaleString("en-US");
  if (h >= 10) return String(Math.round(h));
  return String(round1(h));
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function pct(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export function fmtDate(unix: number): string {
  const d = new Date(unix * 1000);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

/* ------------------------------------------------------------------ */
/* edits <-> URL hash                                                  */
/* ------------------------------------------------------------------ */

export function encodeEdits(e: Edits): string {
  const json = JSON.stringify(e);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeEdits(s: string): Edits | null {
  try {
    const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const e = JSON.parse(new TextDecoder().decode(bytes)) as Partial<Edits>;
    if (e?.v !== 1) return null;
    return {
      v: 1,
      hidden: Array.isArray(e.hidden) ? e.hidden.filter((x) => typeof x === "number") : [],
      hours: e.hours && typeof e.hours === "object" ? e.hours : {},
      custom: Array.isArray(e.custom)
        ? e.custom
            .filter((c) => c && typeof c.id === "number")
            .map((c) => ({ id: c.id, name: String(c.name ?? "").slice(0, 60), hours: Number(c.hours) || 0 }))
        : [],
      name: typeof e.name === "string" ? e.name.slice(0, 40) : undefined,
      period: typeof e.period === "string" && /^(year|q[1-4]|m([1-9]|1[0-2]))$/.test(e.period) ? e.period : undefined,
      palette: e.palette === "ink" || e.palette === "steam" ? e.palette : "loud",
    };
  } catch {
    return null;
  }
}

/** Small deterministic hash, used for seeding the generated graphics. */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
