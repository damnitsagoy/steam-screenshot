"use client";

import { fmtHours, type WrappedView } from "@/lib/wrapped";
import { Art, Kicker, Mark, Shell, fitLine, font, wide } from "./kit";
import { swatch } from "./theme";

const GRID_W = 472;
const GRID_H = 640;
const GAP = 6;

/**
 * The show-off card: every game you played, as a wall of box art. Your #1
 * gets a double-size tile; the grid picks the fewest columns that fit
 * everything, so a small library gets big art and a big one still fits.
 */
export default function WallCard({ v }: { v: WrappedView }) {
  const sw = swatch(v.palette, "wall");
  const { cols, cellW, cellH, capacity } = layout(v.games.length);
  const overflow = v.games.length - capacity;
  // Leave the last tile for "+N more" when everything doesn't fit.
  const shown = overflow > 0 ? v.games.slice(0, capacity - 1) : v.games;

  return (
    <Shell id="card-wall" sw={sw}>
      <div style={{ position: "absolute", left: 34, right: 34, top: 34, display: "flex", justifyContent: "space-between" }}>
        <Mark label={v.period.mark} color={sw.fg} />
        <Kicker color={sw.muted}>the collection</Kicker>
      </div>

      <div style={{ position: "absolute", left: 34, right: 34, top: 78 }}>
        <div style={{ ...wide(125, 900), lineHeight: 0.92, letterSpacing: "-0.03em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
          <div style={{ fontSize: v.period.full ? 40 : fitLine("EVERYTHING I PLAYED", 40) }}>
            {v.period.full ? "Everything I" : "Everything I played"}
          </div>
          <div style={{ fontSize: fitLine(v.period.full ? `PLAYED IN ${v.period.label}` : `IN ${v.period.label}`, 40) }}>
            {v.period.full ? "played in " : "in "}
            {v.period.label}
          </div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 34,
          top: 186,
          width: GRID_W,
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${cellW}px)`,
          gridAutoRows: `${cellH}px`,
          gridAutoFlow: "dense",
          gap: GAP,
        }}
      >
        {shown.map((g, i) => {
          const big = i === 0;
          const w = big ? cellW * 2 + GAP : cellW;
          const h = big ? cellH * 2 + GAP : cellH;
          return (
            <div
              key={g.appid}
              style={{
                position: "relative",
                gridColumn: big ? "span 2" : undefined,
                gridRow: big ? "span 2" : undefined,
                overflow: "hidden",
                outline: big ? `3px solid ${sw.accent}` : "none",
                outlineOffset: big ? -3 : 0,
              }}
            >
              <Art game={g} kind="portrait" style={{ width: w, height: h }} />
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: 0,
                  background: big ? sw.accent : sw.bg,
                  color: big ? "#0c0c0c" : sw.fg,
                  fontFamily: font.label,
                  fontSize: big ? 13 : cols >= 6 ? 9 : 10,
                  fontWeight: big ? 700 : 400,
                  padding: big ? "3px 7px" : "1px 4px",
                }}
              >
                {fmtHours(g.hours)}h
              </span>
            </div>
          );
        })}
        {overflow > 0 && (
          <div
            style={{
              border: `2px solid ${sw.fg}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
            }}
          >
            <div style={{ ...wide(80, 900), fontSize: cols >= 6 ? 24 : 30, lineHeight: 1 }}>+{overflow + 1}</div>
            <div style={{ fontFamily: font.label, fontSize: 9, marginTop: 4, opacity: 0.7 }}>MORE</div>
          </div>
        )}
      </div>

      <div
        style={{
          position: "absolute",
          left: 34,
          right: 34,
          bottom: 34,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          borderTop: `2px solid ${sw.fg}`,
          paddingTop: 12,
        }}
      >
        <div style={{ ...wide(90, 900), fontSize: 34, lineHeight: 1, letterSpacing: "-0.03em" }}>
          {v.games.length} games
        </div>
        <div style={{ ...wide(90, 900), fontSize: 34, lineHeight: 1, letterSpacing: "-0.03em", color: sw.accent }}>
          {v.estimated ? "~" : ""}
          {fmtHours(v.totalHours)}h
        </div>
      </div>
    </Shell>
  );
}

/** Fewest columns (3 to 7) whose grid holds every game; #1 uses 4 cells. */
function layout(n: number) {
  let best = { cols: 7, cellW: 0, cellH: 0, capacity: 0 };
  for (let cols = 3; cols <= 7; cols++) {
    const cellW = Math.floor((GRID_W - (cols - 1) * GAP) / cols);
    const cellH = Math.round(cellW * 1.5);
    const rows = Math.max(2, Math.floor((GRID_H + GAP) / (cellH + GAP)));
    const capacity = cols * rows - 3;
    best = { cols, cellW, cellH, capacity };
    if (capacity >= n) break;
  }
  return best;
}
