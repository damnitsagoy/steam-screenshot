"use client";

import { fmtDate, fmtHours, type WrappedView } from "@/lib/wrapped";
import { Art, Kicker, Mark, Shell, fitLine, fitSize, wide } from "./kit";
import { swatch } from "./theme";

/** Slide 1: the first game you launched this year, as a taped-in photo. */
export default function IntroCard({ v }: { v: WrappedView }) {
  const sw = swatch(v.palette, "intro");
  const g = v.intro!;
  const title = g.name;
  const line1 = `Your ${v.period.name}`;
  return (
    <Shell id="card-intro" sw={sw}>
      <div style={{ position: "absolute", inset: 0, padding: "34px 34px 30px", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Mark label={v.period.mark} color={sw.fg} />
          <Kicker color={sw.muted}>01 / intro game</Kicker>
        </div>

        <div
          style={{
            ...wide(125, 900),
            fontSize: fitLine(line1.toUpperCase(), 50),
            lineHeight: 0.9,
            letterSpacing: "-0.03em",
            marginTop: 34,
            textTransform: "uppercase",
          }}
        >
          {line1}
          <br />
          started with
        </div>

        {/* Photo print, slightly crooked, held by two strips of tape. */}
        <div style={{ position: "relative", flex: 1, marginTop: 10 }}>
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 30,
              width: 262,
              padding: "12px 12px 44px",
              background: "#fbf8f1",
              transform: "translateX(-50%) rotate(-4deg)",
              boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
            }}
          >
            <Art game={g} kind="portrait" style={{ width: 238, height: 357 }} />
            <div
              style={{
                position: "absolute",
                left: 14,
                bottom: 12,
                fontFamily: "var(--font-label)",
                fontSize: 12,
                color: "#2a2a2a",
              }}
            >
              {g.firstPlayed ? `${fmtDate(g.firstPlayed)}, ${v.year}` : v.period.label}
            </div>
          </div>
          <Tape style={{ left: 118, top: 14, transform: "rotate(-18deg)" }} />
          <Tape style={{ right: 108, top: 24, transform: "rotate(14deg)" }} />
        </div>

        <div
          style={{
            ...wide(100, 800),
            fontSize: fitSize(title, 44, 16, 26),
            lineHeight: 1,
            letterSpacing: "-0.02em",
            color: sw.accent,
          }}
        >
          {title}
        </div>
        <div style={{ marginTop: 10, fontSize: 16, color: sw.muted, lineHeight: 1.35 }}>
          First launch of {v.period.label}. You went on to play it for {fmtHours(g.hours)} hours{v.period.full ? "" : ` that ${v.period.noun}`}.
        </div>
      </div>
    </Shell>
  );
}

function Tape({ style }: { style: React.CSSProperties }) {
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        width: 92,
        height: 28,
        background: "rgba(255,245,200,0.62)",
        boxShadow: "0 1px 2px rgba(0,0,0,0.12)",
        zIndex: 2,
        ...style,
      }}
    />
  );
}
