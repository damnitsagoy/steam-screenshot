"use client";

import { fmtDate, fmtHours, pct, type WrappedView } from "@/lib/wrapped";
import { Art, Kicker, Mark, Shell, fitSize, font, wide } from "./kit";
import { swatch } from "./theme";

/** Slide 3: your number one, big art, and the receipts for it. */
export default function TopGameCard({ v }: { v: WrappedView }) {
  const sw = swatch(v.palette, "top");
  const g = v.games[0];
  const stats: [string, string][] = [
    ["Hours", fmtHours(g.hours)],
    [`Of your ${v.period.noun}`, pct(g.share)],
  ];
  if (g.sessions) stats.push(["Sessions", g.sessions.toLocaleString("en-US")]);
  if (g.streakDays) stats.push(["Day streak", String(g.streakDays)]);
  else if (g.firstPlayed) stats.push(["First played", fmtDate(g.firstPlayed)]);

  return (
    <Shell id="card-top" sw={sw}>
      <div style={{ position: "absolute", inset: 0, height: 430, overflow: "hidden" }}>
        <Art game={g} kind="hero" style={{ width: "100%", height: 430, filter: "saturate(1.05)" }} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0) 30%, ${sw.bg} 100%)`,
          }}
        />
      </div>

      <div style={{ position: "absolute", left: 34, right: 34, top: 34, display: "flex", justifyContent: "space-between" }}>
        <Mark label={v.period.mark} color="#ffffff" />
        <Kicker color="rgba(255,255,255,0.8)">03 / number one</Kicker>
      </div>

      <div style={{ position: "absolute", left: 34, top: 300, display: "flex", gap: 22, alignItems: "flex-end" }}>
        <div style={{ boxShadow: "0 20px 50px rgba(0,0,0,0.55)", outline: `3px solid ${sw.fg}` }}>
          <Art game={g} kind="portrait" style={{ width: 168, height: 252 }} />
        </div>
        <div
          style={{
            ...wide(62, 900),
            fontSize: 200,
            lineHeight: 0.72,
            color: sw.accent,
            letterSpacing: "-0.06em",
          }}
        >
          #1
        </div>
      </div>

      <div style={{ position: "absolute", left: 34, right: 34, top: 584 }}>
        <Kicker color={sw.muted}>Your most played game</Kicker>
        <div
          style={{
            ...wide(100, 900),
            fontSize: fitSize(g.name, 46, 16, 28),
            lineHeight: 0.98,
            letterSpacing: "-0.025em",
            marginTop: 8,
          }}
        >
          {g.name}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 34,
          right: 34,
          bottom: 34,
          display: "grid",
          gridTemplateColumns: `repeat(${stats.length}, 1fr)`,
          borderTop: `2px solid ${sw.fg}`,
        }}
      >
        {stats.map(([k, val], i) => (
          <div
            key={k}
            style={{
              padding: "14px 0 0",
              paddingLeft: i ? 14 : 0,
              borderLeft: i ? `1px solid ${sw.muted}` : "none",
            }}
          >
            <div style={{ ...wide(90, 800), fontSize: 34, letterSpacing: "-0.03em", lineHeight: 1 }}>{val}</div>
            <div style={{ fontFamily: font.label, fontSize: 11, color: sw.muted, textTransform: "uppercase", marginTop: 6 }}>
              {k}
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}
