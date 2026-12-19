"use client";

import { fmtHours, pct, type WrappedView } from "@/lib/wrapped";
import { Art, Barcode, Shell, clampName, font, wide } from "./kit";
import { swatch } from "./theme";

/** A magazine cover: masthead, cover star, cover lines, barcode. */
export default function EditorialCard({ v, seed }: { v: WrappedView; seed: string }) {
  const sw = swatch(v.palette, "editorial");
  const [g1, ...others] = v.games;
  const lines = others.slice(0, 4);
  return (
    <Shell id="card-editorial" sw={sw}>
      {/* Cover image sits behind the masthead, like a real cover. */}
      <div style={{ position: "absolute", left: 150, top: 96, width: 360, height: 540, overflow: "hidden" }}>
        <Art game={g1} kind="portrait" style={{ width: 360, height: 540 }} />
      </div>

      <div
        style={{
          position: "absolute",
          left: 22,
          right: 22,
          top: 22,
          fontFamily: font.serif,
          fontSize: 156,
          lineHeight: 0.8,
          letterSpacing: "-0.04em",
          color: sw.fg,
          mixBlendMode: "normal",
        }}
      >
        Played.
      </div>
      <div
        style={{
          position: "absolute",
          left: 26,
          right: 26,
          top: 160,
          display: "flex",
          fontFamily: font.mono,
          fontSize: 11,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          borderTop: `1px solid ${sw.fg}`,
          paddingTop: 6,
          color: sw.fg,
          width: 118,
          whiteSpace: "nowrap",
        }}
      >
        <span>The {v.year} issue</span>
      </div>

      {/* Cover lines, left column */}
      <div style={{ position: "absolute", left: 26, top: 210, width: 150 }}>
        {lines.map((g, i) => (
          <div key={g.appid} style={{ marginBottom: 20, background: sw.bg, padding: "2px 6px 4px 0" }}>
            <div style={{ fontFamily: font.mono, fontSize: 11, color: sw.accent, letterSpacing: "0.08em" }}>No.{i + 2}</div>
            <div style={{ ...wide(85, 800), fontSize: 17, lineHeight: 1.02, letterSpacing: "-0.01em" }}>{clampName(g.name, 28)}</div>
            <div style={{ fontFamily: font.serif, fontStyle: "italic", fontSize: 16 }}>{fmtHours(g.hours)} hours</div>
          </div>
        ))}
      </div>

      {/* Cover story */}
      <div style={{ position: "absolute", left: 26, right: 26, top: 652 }}>
        <div style={{ fontFamily: font.mono, fontSize: 11, color: sw.accent, letterSpacing: "0.12em", textTransform: "uppercase" }}>
          Cover story · {pct(g1.share)} of the year
        </div>
        <div style={{ fontFamily: font.serif, fontSize: 52, lineHeight: 0.95, letterSpacing: "-0.02em", marginTop: 8 }}>
          {clampName(g1.name, 30)}: <span style={{ fontStyle: "italic" }}>{fmtHours(g1.hours)} hours and counting.</span>
        </div>
      </div>

      <div style={{ position: "absolute", left: 26, right: 26, bottom: 26, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ fontFamily: font.mono, fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", lineHeight: 1.6 }}>
          {v.name}
          <br />
          {v.games.length} games · {v.estimated ? "~" : ""}
          {fmtHours(v.totalHours)}h total
          <br />
          {v.status.title}
        </div>
        <div style={{ background: "#ffffff", padding: "6px 8px 4px", textAlign: "center" }}>
          <Barcode value={seed + "cover"} color="#111" width={120} height={40} />
          <div style={{ fontFamily: font.mono, fontSize: 9, marginTop: 2, color: "#111" }}>{seed.slice(-12)}</div>
        </div>
      </div>
    </Shell>
  );
}
