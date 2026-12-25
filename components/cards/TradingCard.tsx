"use client";

import { fmtHours, hashString, type WrappedView } from "@/lib/wrapped";
import { Art, Mark, Shell, clampName, fitLine, font, wide } from "./kit";
import { swatch } from "./theme";

/**
 * Collectible card: top 5 games + total time, like a trading card you'd
 * pull from a pack. Foil edge is a conic gradient; the pattern behind it is
 * plain repeated type, no generated imagery.
 */
export default function TradingCard({ v, seed }: { v: WrappedView; seed: string }) {
  const sw = swatch(v.palette, "trading");
  const top = v.games.slice(0, 5);
  const g1 = top[0];
  const no = String(hashString(seed + v.period.mark) % 999).padStart(3, "0");
  const stars = Math.min(5, Math.max(1, Math.ceil(v.totalHours / 150)));
  const cream = "#f7f1e3";

  return (
    <Shell id="card-trading" sw={sw}>
      {/* Repeated wordmark pattern */}
      <div style={{ position: "absolute", inset: -40, transform: "rotate(-12deg)", opacity: 0.16, color: "#ffffff" }} aria-hidden>
        {Array.from({ length: 16 }, (_, r) => (
          <div key={r} style={{ ...wide(125, 900), fontSize: 46, whiteSpace: "nowrap", lineHeight: 1.25, marginLeft: (r % 2) * -80 }}>
            WRAPPED {v.period.mark} / WRAPPED {v.period.mark} / WRAPPED {v.period.mark}
          </div>
        ))}
      </div>

      <div style={{ position: "absolute", left: 34, top: 34 }}>
        <Mark label={v.period.mark} color="#ffffff" />
      </div>

      {/* Foil frame */}
      <div
        style={{
          position: "absolute",
          left: 58,
          top: 96,
          width: 424,
          height: 640,
          borderRadius: 22,
          padding: 7,
          background:
            "conic-gradient(from 210deg, #ffd34d, #ff9ee2, #7ad7ff, #d7ff3a, #ffd34d, #ff9ee2, #7ad7ff, #ffd34d)",
          boxShadow: "0 30px 60px rgba(0,0,0,0.4)",
          transform: "rotate(-2deg)",
        }}
      >
        <div style={{ width: "100%", height: "100%", borderRadius: 16, background: cream, color: sw.fg, padding: 16, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ ...wide(110, 900), fontSize: 22, letterSpacing: "-0.02em" }}>{clampName(v.name, 18)}</div>
            <div style={{ fontFamily: font.label, fontSize: 12 }}>{"★".repeat(stars)}{"☆".repeat(5 - stars)}</div>
          </div>

          <div style={{ marginTop: 10, border: `3px solid ${sw.fg}`, height: 210, overflow: "hidden", position: "relative" }}>
            <Art game={g1} kind="hero" style={{ width: "100%", height: 210 }} />
            <div
              style={{
                position: "absolute",
                left: 0,
                bottom: 0,
                background: sw.fg,
                color: cream,
                fontFamily: font.label,
                fontSize: 11,
                padding: "4px 8px",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              {v.status.title}
            </div>
          </div>

          <div style={{ fontFamily: font.label, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 14, opacity: 0.65 }}>
            Top 5 games
          </div>
          <div style={{ marginTop: 6 }}>
            {top.map((g, i) => (
              <div
                key={g.appid}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "7px 0",
                  borderBottom: i < top.length - 1 ? `1px dashed ${sw.muted}` : "none",
                }}
              >
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    background: i === 0 ? sw.accent : "transparent",
                    border: `2px solid ${sw.fg}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: font.label,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {i + 1}
                </div>
                <div style={{ flex: 1, ...wide(100, 750), fontSize: 17, letterSpacing: "-0.01em" }}>{clampName(g.name, 24)}</div>
                <div style={{ fontFamily: font.label, fontSize: 13 }}>{fmtHours(g.hours)}h</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: `3px solid ${sw.fg}`, paddingTop: 10 }}>
            <div>
              <div style={{ fontFamily: font.label, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.1em", opacity: 0.65 }}>Total time</div>
              <div style={{ ...wide(80, 900), fontSize: 38, lineHeight: 0.95, letterSpacing: "-0.03em" }}>
                {v.estimated ? "~" : ""}
                {fmtHours(v.totalHours)}h
              </div>
            </div>
            <div style={{ fontFamily: font.label, fontSize: 11, textAlign: "right", opacity: 0.7 }}>
              No. {no}
              <br />
              {v.period.label} edition
            </div>
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", left: 34, right: 34, bottom: 34, color: "#ffffff", ...wide(125, 900), fontSize: 30, letterSpacing: "-0.02em", textTransform: "uppercase", lineHeight: 0.95 }}>
        <span style={{ fontSize: fitLine(`Your ${v.period.label} card`.toUpperCase(), 30) }}>Your {v.period.label} card</span>
        <div style={{ fontFamily: font.label, fontSize: 12, fontWeight: 400, letterSpacing: "0.1em", marginTop: 8, opacity: 0.8 }}>
          {v.games.length} GAMES PLAYED / {v.topTags[0]?.toUpperCase() ?? "ALL GENRES"}
        </div>
      </div>
    </Shell>
  );
}
