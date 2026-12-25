"use client";

import type { WrappedView } from "@/lib/wrapped";
import { Kicker, Mark, Shell, font, wide } from "./kit";
import { swatch } from "./theme";

/** Slide 5: your player status, as a rubber stamp. */
export default function StatusCard({ v }: { v: WrappedView }) {
  const sw = swatch(v.palette, "status");
  const s = v.status;
  const unit = `${s.title.toUpperCase()} / ${v.period.label.toUpperCase()} / `;
  const ring = unit.repeat(Math.max(2, Math.ceil(64 / unit.length)));
  const circumference = 2 * Math.PI * 150;
  return (
    <Shell id="card-status" sw={sw}>
      <div style={{ position: "absolute", left: 34, right: 34, top: 34, display: "flex", justifyContent: "space-between" }}>
        <Mark label={v.period.mark} color={sw.fg} />
        <Kicker color={sw.muted}>05 / player status</Kicker>
      </div>

      <div style={{ position: "absolute", left: 34, top: 92 }}>
        <Kicker color={sw.fg}>Your player status is</Kicker>
      </div>

      {/* Stamp: text on a circle path, double ring, rotated a touch. */}
      <svg
        width={440}
        height={440}
        viewBox="0 0 400 400"
        style={{ position: "absolute", left: 50, top: 128, transform: "rotate(-8deg)" }}
        aria-hidden
      >
        <defs>
          <path id="stamp-ring" d="M200,200 m-150,0 a150,150 0 1,1 300,0 a150,150 0 1,1 -300,0" />
        </defs>
        <circle cx={200} cy={200} r={182} fill="none" stroke={sw.accent} strokeWidth={6} />
        <circle cx={200} cy={200} r={170} fill="none" stroke={sw.accent} strokeWidth={2} />
        <circle cx={200} cy={200} r={128} fill="none" stroke={sw.accent} strokeWidth={2} />
        <text fontFamily="var(--font-label)" fontSize={19} letterSpacing={4} fill={sw.accent} fontWeight={700}>
          <textPath href="#stamp-ring" textLength={circumference - 6} lengthAdjust="spacing">
            {ring}
          </textPath>
        </text>
        <StatusGlyph k={s.key} color={sw.accent} />
      </svg>

      <div style={{ position: "absolute", left: 34, right: 34, top: 600 }}>
        <div style={{ ...wide(118, 900), fontSize: 60, lineHeight: 0.9, letterSpacing: "-0.035em", textTransform: "uppercase" }}>
          {s.title}
        </div>
        <div style={{ fontFamily: font.serif, fontStyle: "italic", fontSize: 34, lineHeight: 1.08, marginTop: 18, maxWidth: 450 }}>
          {s.line}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 34,
          right: 34,
          bottom: 34,
          borderTop: `2px solid ${sw.fg}`,
          paddingTop: 12,
          fontFamily: font.label,
          fontSize: 13,
          textTransform: "uppercase",
          letterSpacing: "0.06em",
        }}
      >
        {s.proof}
      </div>
    </Shell>
  );
}

/** A simple hand-drawn-feeling glyph per status, centred in the stamp. */
function StatusGlyph({ k, color }: { k: string; color: string }) {
  const common = { fill: "none", stroke: color, strokeWidth: 7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (k) {
    case "main": // a crown
      return <path {...common} d="M140 236 L150 168 L178 204 L200 156 L222 204 L250 168 L260 236 Z M140 252 H260" />;
    case "marathon": // a long winding road
      return <path {...common} d="M132 250 C170 250 150 200 200 200 C250 200 230 150 268 150" />;
    case "fresh": // a sparkle
      return <path {...common} d="M200 140 L212 188 L260 200 L212 212 L200 260 L188 212 L140 200 L188 188 Z" />;
    case "archivist": // a stack of cartridges
      return <path {...common} d="M150 160 H250 V190 H150 Z M140 200 H260 V230 H140 Z M150 240 H250 V262 H150 Z" />;
    case "sampler": // a grid of dots
      return (
        <g fill={color} stroke={color} strokeWidth={4}>
          {[0, 1, 2].flatMap((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}${c}`}
                x={146 + c * 38}
                y={146 + r * 38}
                width={30}
                height={30}
                fillOpacity={(r + c) % 2 ? 0 : 1}
              />
            ))
          )}
        </g>
      );
    default: // daily: a calendar
      return <path {...common} d="M146 160 H254 V258 H146 Z M146 186 H254 M174 146 V172 M226 146 V172 M170 214 L190 234 L232 200" />;
  }
}
