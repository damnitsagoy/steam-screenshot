"use client";

import { fmtHours, type RankedGame, type WrappedView } from "@/lib/wrapped";
import { Art, Kicker, Mark, Shell, clampName, font, wide } from "./kit";
import { swatch } from "./theme";

const MAX_ROWS = 8;

export function releaseYear(g: RankedGame): number | null {
  return g.releaseDate ? new Date(g.releaseDate * 1000).getUTCFullYear() : null;
}

export function timelineAvailable(v: WrappedView): boolean {
  const years = new Set(v.games.map(releaseYear).filter((y): y is number => y !== null));
  return years.size >= 2;
}

/**
 * Time machine: what you played this year, filed by the year each game
 * came out. Newest at the top, so you read it like digging down.
 */
export default function TimelineCard({ v }: { v: WrappedView }) {
  const sw = swatch(v.palette, "timeline");
  const dated = v.games.filter((g) => releaseYear(g) !== null);

  const byYear = new Map<number, RankedGame[]>();
  for (const g of dated) {
    const y = releaseYear(g)!;
    byYear.set(y, [...(byYear.get(y) ?? []), g]);
  }
  const hoursOf = (gs: RankedGame[]) => gs.reduce((s, g) => s + g.hours, 0);
  const oldest = dated.reduce((a, b) => ((a.releaseDate ?? 0) <= (b.releaseDate ?? 0) ? a : b));
  const oldestYear = releaseYear(oldest)!;
  // Too many years: keep the ones you spent the most time in, plus the
  // oldest, so the "span" headline matches what's on the card.
  const years = [...byYear.entries()]
    .sort((a, b) => hoursOf(b[1]) - hoursOf(a[1]))
    .filter(([y]) => y !== oldestYear)
    .slice(0, MAX_ROWS - 1)
    .concat([[oldestYear, byYear.get(oldestYear)!]])
    .sort((a, b) => b[0] - a[0]);
  const maxHours = Math.max(...years.map(([, gs]) => hoursOf(gs)), 1);

  const newest = dated.reduce((a, b) => ((a.releaseDate ?? 0) >= (b.releaseDate ?? 0) ? a : b));
  const span = releaseYear(newest)! - oldestYear + 1;
  const thisYearHours = hoursOf(byYear.get(v.year) ?? []);
  const thisYearShare = v.totalHours > 0 ? Math.round((thisYearHours / v.totalHours) * 100) : 0;

  return (
    <Shell id="card-timeline" sw={sw}>
      <div style={{ position: "absolute", left: 34, right: 34, top: 34, display: "flex", justifyContent: "space-between" }}>
        <Mark label={v.period.mark} color={sw.fg} />
        <Kicker color={sw.muted}>time machine</Kicker>
      </div>

      <div style={{ position: "absolute", left: 34, right: 34, top: 78 }}>
        <div style={{ ...wide(125, 900), fontSize: 40, lineHeight: 0.92, letterSpacing: "-0.03em", textTransform: "uppercase" }}>
          My games span
          <br />
          <span style={{ color: sw.accent }}>{span} years</span>
        </div>
      </div>

      <div style={{ position: "absolute", left: 34, right: 34, top: 194 }}>
        {years.map(([year, gs]) => {
          const h = hoursOf(gs);
          const sorted = [...gs].sort((a, b) => b.hours - a.hours);
          return (
            <div
              key={year}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "8px 0",
                borderTop: `1px solid ${sw.muted}`,
              }}
            >
              <div style={{ ...wide(62, 900), fontSize: 46, lineHeight: 0.9, width: 92, letterSpacing: "-0.03em" }}>{year}</div>
              <div style={{ display: "flex", gap: 5, width: 252 }}>
                {sorted.slice(0, 3).map((g) => (
                  <Art key={g.appid} game={g} kind="header" style={{ width: 80, height: 37, flexShrink: 0 }} />
                ))}
                {sorted.length > 3 && (
                  <div style={{ fontFamily: font.label, fontSize: 11, alignSelf: "center", marginLeft: 2 }}>+{sorted.length - 3}</div>
                )}
              </div>
              <div style={{ flex: 1, textAlign: "right" }}>
                <div style={{ fontFamily: font.label, fontSize: 13 }}>{fmtHours(h)}h</div>
                <div style={{ height: 4, background: "rgba(255,255,255,0.2)", marginTop: 4 }}>
                  <div style={{ height: 4, width: `${Math.max(6, (h / maxHours) * 100)}%`, background: sw.accent, marginLeft: "auto" }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: "absolute",
          left: 34,
          right: 34,
          bottom: 34,
          borderTop: `2px solid ${sw.fg}`,
          paddingTop: 12,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 16,
        }}
      >
        <Fact label="Oldest" value={clampName(oldest.name, 24)} sub={String(releaseYear(oldest))} />
        <Fact label={`Released in ${v.year}`} value={`${thisYearShare}% of my hours`} sub={`${fmtHours(thisYearHours)}h on new releases`} />
      </div>
    </Shell>
  );
}

function Fact({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div>
      <div style={{ fontFamily: font.label, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em", opacity: 0.7 }}>{label}</div>
      <div style={{ ...wide(100, 800), fontSize: 20, lineHeight: 1.1, marginTop: 4, letterSpacing: "-0.015em" }}>{value}</div>
      <div style={{ fontFamily: font.label, fontSize: 12, opacity: 0.7, marginTop: 2 }}>{sub}</div>
    </div>
  );
}
