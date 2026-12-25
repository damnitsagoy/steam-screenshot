"use client";

import { useMemo } from "react";
import { ridgePath, ridgeValues } from "@/lib/topo";
import { MONTHS, MONTH_NAMES, fmtHours, hashString, type WrappedView } from "@/lib/wrapped";
import { Mark, Shell, clampName, font, wide } from "./kit";
import { swatch } from "./theme";

const LINE_W = 360;
const ROW = 44;
const AMP = 82;
/** first baseline sits a full peak below the top, so January never clips */
const TOP = AMP + 8;

/**
 * Slide 4: twelve ridgelines, one per month. Every game sits at its own x
 * position, so you can follow a game's bump down the months.
 */
export default function MonthsCard({ v, seed }: { v: WrappedView; seed: string }) {
  const sw = swatch(v.palette, "months");
  const months = v.months!;

  const rows = useMemo(() => {
    const games = v.games.filter((g) => g.months).slice(0, 16);
    const raw = months.map((total, m) => {
      const bumps = games
        .map((g) => {
          const scale = g.seconds ? g.hours / (g.seconds / 3600) : 1;
          const h = ((g.months![m] ?? 0) / 3600) * scale;
          const pos = 0.16 + ((hashString(`${seed}:${g.appid}`) % 1000) / 1000) * 0.68;
          // sqrt compresses the range so smaller games still leave a mark
          return { pos, amp: Math.sqrt(h), width: 9 + Math.sqrt(g.share) * 26 };
        })
        .filter((b) => b.amp > 0.05);
      return { total, values: ridgeValues(bumps, LINE_W, hashString(`${seed}:${m}`)) };
    });
    const max = Math.max(1e-6, ...raw.flatMap((r) => r.values));
    return raw.map((r) => ({ total: r.total, ...ridgePath(r.values, LINE_W, AMP / max) }));
  }, [months, v.games, seed]);

  const peak = v.busiestMonth ?? 0;
  const peakGame = useMemo(() => {
    let best: { name: string; h: number } | null = null;
    for (const g of v.games) {
      if (!g.months || !g.seconds) continue;
      const h = (g.months[peak] / 3600) * (g.hours / (g.seconds / 3600));
      if (!best || h > best.h) best = { name: g.name, h };
    }
    return best;
  }, [v.games, peak]);

  return (
    <Shell id="card-months" sw={sw}>
      <div style={{ position: "absolute", left: 34, right: 34, top: 34, display: "flex", justifyContent: "space-between" }}>
        <Mark label={v.period.mark} color={sw.fg} />
      </div>

      <div style={{ position: "absolute", left: 34, top: 80, ...wide(125, 900), fontSize: 40, lineHeight: 0.92, letterSpacing: "-0.03em", textTransform: "uppercase" }}>
        Month
        <br />
        by month
      </div>

      <svg
        width={540}
        height={TOP + ROW * 11 + 12}
        viewBox={`0 0 540 ${TOP + ROW * 11 + 12}`}
        style={{ position: "absolute", left: 0, top: 150, overflow: "visible" }}
        aria-hidden
      >
        {rows.map((r, m) => {
          const y = TOP + m * ROW;
          const isPeak = m === peak;
          return (
            <g key={m} transform={`translate(0 ${y})`}>
              <text x={34} y={0} fontFamily="var(--font-label)" fontSize={12} fill={sw.fg} opacity={isPeak ? 1 : 0.75}>
                {MONTHS[m].toUpperCase()}
              </text>
              <g transform="translate(84 0)">
                <path d={r.fill} fill={sw.bg} />
                <path d={r.line} fill="none" stroke={isPeak ? sw.accent : sw.fg} strokeWidth={isPeak ? 2.6 : 1.6} strokeLinejoin="round" />
              </g>
              <text
                x={506}
                y={0}
                textAnchor="end"
                fontFamily="var(--font-label)"
                fontSize={12}
                fill={sw.fg}
                opacity={isPeak ? 1 : 0.75}
              >
                {fmtHours(r.total)}h
              </text>
            </g>
          );
        })}
      </svg>

      <div style={{ position: "absolute", left: 34, right: 34, bottom: 34, borderTop: `2px solid ${sw.fg}`, paddingTop: 14 }}>
        <div style={{ ...wide(100, 900), fontSize: 30, letterSpacing: "-0.02em", lineHeight: 1.02 }}>
          Peak: {MONTH_NAMES[peak]}, {fmtHours(months[peak])} hours
        </div>
        {peakGame && (
          <div style={{ fontFamily: font.label, fontSize: 13, marginTop: 8, color: sw.muted }}>
            MOSTLY {clampName(peakGame.name, 30).toUpperCase()}
          </div>
        )}
      </div>
    </Shell>
  );
}
