"use client";

import { fmtDate, fmtHours, type WrappedView } from "@/lib/wrapped";
import { Art, Mark, Shell, fitLine, fitSize, wide } from "./kit";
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

        {/* Photo print, slightly crooked, held by two strips of tape. It's
            centred in the space between the title and the name. */}
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", minHeight: 0 }}>
          <div style={{ position: "relative", transform: "rotate(-4deg)" }}>
            <div
              style={{
                width: 316,
                padding: "13px 13px 46px",
                background: "#fbf8f1",
                boxShadow: "0 22px 46px rgba(0,0,0,0.38)",
                position: "relative",
              }}
            >
              <Art game={g} kind="portrait" style={{ width: 290, height: 435 }} />
              <div
                style={{
                  position: "absolute",
                  left: 15,
                  bottom: 15,
                  fontFamily: "var(--font-label)",
                  fontSize: 13,
                  color: "#2a2a2a",
                }}
              >
                {g.firstPlayed ? `${fmtDate(g.firstPlayed)}, ${v.year}` : v.period.label}
              </div>
            </div>
            <Tape style={{ left: -26, top: -8, transform: "rotate(-24deg)" }} />
            <Tape style={{ right: -26, top: -4, transform: "rotate(20deg)" }} />
          </div>
        </div>

        <div
          style={{
            ...wide(100, 800),
            fontSize: fitSize(title, 44, 16, 26),
            lineHeight: 1,
            letterSpacing: "-0.02em",
            color: sw.accent,
            marginTop: 8,
          }}
        >
          {title}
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
