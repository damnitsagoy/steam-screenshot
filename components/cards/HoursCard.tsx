"use client";

import { useMemo } from "react";
import { drawTopo, makePeaks } from "@/lib/topo";
import { fmtHours, hashString, type WrappedView } from "@/lib/wrapped";
import { CARD_H, CARD_W, Kicker, Mark, Shell, clampName, font, wide } from "./kit";
import { swatch } from "./theme";

/**
 * Slide 2: total hours over a contour map of your year. Each peak is one
 * of your games; the taller and wider, the more hours. Top three are
 * labelled like summits.
 */
export default function HoursCard({ v, seed }: { v: WrappedView; seed: string }) {
  const sw = swatch(v.palette, "hours");
  const peaks = useMemo(
    () => makePeaks(v.games, seed, CARD_W, CARD_H),
    // re-run only when the ranking actually changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seed, v.games.map((g) => `${g.appid}:${g.share.toFixed(3)}`).join(",")]
  );
  const topo = useMemo(
    () =>
      drawTopo({
        width: CARD_W,
        height: CARD_H,
        scale: 2,
        peaks,
        seed: hashString(seed),
        color: sw.fg,
      }),
    [peaks, seed, sw.fg]
  );

  const days = v.totalHours / 24;
  return (
    <Shell id="card-hours" sw={sw}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={topo} alt="" style={{ position: "absolute", inset: 0, width: CARD_W, height: CARD_H, opacity: 0.55 }} />

      {peaks
        .filter((p) => p.label)
        .map((p, i) => {
          // Labels on the right half point left so they never run off the card.
          const flip = p.x > CARD_W * 0.52;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                top: p.y,
                ...(flip ? { right: CARD_W - p.x } : { left: p.x }),
                transform: flip ? "translate(5px,-50%)" : "translate(-5px,-50%)",
                display: "flex",
                flexDirection: flip ? "row-reverse" : "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <svg width="12" height="11" viewBox="0 0 12 11" style={{ flexShrink: 0 }} aria-hidden>
                <path d="M6 0.5 L11.5 10.5 H0.5 Z" fill={sw.fg} stroke={sw.bg} strokeWidth="1.2" strokeLinejoin="round" />
              </svg>
              <div
                style={{
                  fontFamily: font.label,
                  fontSize: 11,
                  background: sw.bg,
                  padding: "2px 5px",
                  whiteSpace: "nowrap",
                  letterSpacing: "0.04em",
                }}
              >
                {clampName(p.label!, 20).toUpperCase()} / {fmtHours(v.games[i].hours)}H
              </div>
            </div>
          );
        })}

      <div style={{ position: "absolute", left: 34, right: 34, top: 34, display: "flex", justifyContent: "space-between" }}>
        <Mark label={v.period.mark} color={sw.fg} />
        <Kicker color={sw.muted}>02 / time played</Kicker>
      </div>

      <div style={{ position: "absolute", left: 30, right: 30, bottom: 34 }}>
        <Kicker color={sw.fg} style={{ marginBottom: 6, background: sw.bg, display: "inline-block", padding: "2px 4px" }}>
          The topography of your {v.period.noun}
        </Kicker>
        <div style={{ ...wide(70, 900), fontSize: 196, lineHeight: 0.8, letterSpacing: "-0.05em" }}>
          {v.estimated ? "~" : ""}
          {fmtHours(v.totalHours)}
        </div>
        <div style={{ ...wide(125, 800), fontSize: 30, textTransform: "uppercase", letterSpacing: "-0.02em", marginTop: 6 }}>
          hours played
        </div>
        <div
          style={{
            marginTop: 12,
            fontSize: 16,
            lineHeight: 1.35,
            maxWidth: 400,
            background: sw.bg,
            display: "inline-block",
            padding: "2px 4px",
          }}
        >
          That&apos;s {days >= 2 ? `${Math.round(days)} full days` : `${fmtHours(v.totalHours)} hours`} across{" "}
          {v.games.length} {v.games.length === 1 ? "game" : "games"}
          {v.totalSessions ? `, in ${v.totalSessions.toLocaleString("en-US")} sessions` : ""}.
        </div>
      </div>
    </Shell>
  );
}
