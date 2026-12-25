"use client";

import { fmtHours, type WrappedView } from "@/lib/wrapped";
import { Barcode, Shell, clampName, font } from "./kit";
import { swatch } from "./theme";

const PAPER_W = 404;

/** Thermal-printer receipt of the year. */
export default function ReceiptCard({ v, seed }: { v: WrappedView; seed: string }) {
  const sw = swatch(v.palette, "receipt");
  const items = v.games.slice(0, 10);
  const rest = v.games.slice(10);
  const restHours = rest.reduce((s, g) => s + g.hours, 0);
  const ink = "#161616";
  const line = (a: string, b: string, bold = false) => (
    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: bold ? 700 : 400 }}>
      <span>{a}</span>
      <span>{b}</span>
    </div>
  );

  return (
    <Shell id="card-receipt" sw={sw}>
      <div
        style={{
          position: "absolute",
          left: (540 - PAPER_W) / 2,
          top: 46,
          width: PAPER_W,
          background: "#fbfaf6",
          color: ink,
          fontFamily: font.label,
          fontSize: 13,
          lineHeight: 1.55,
          padding: "26px 24px 34px",
          boxShadow: "0 24px 40px rgba(0,0,0,0.18)",
          transform: "rotate(1.2deg)",
          // zig-zag torn bottom edge
          clipPath: zigzag(PAPER_W),
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "0.08em" }}>STEAM WRAPPED</div>
          <div>THE {v.period.label.toUpperCase()} RECEIPT</div>
          <div style={{ marginTop: 6 }}>CUSTOMER: {clampName(v.name, 22).toUpperCase()}</div>
          <div>ORDER #{seed.slice(-6)}-{v.period.mark.toUpperCase()}</div>
          <div>{v.windowLabel.toUpperCase()}</div>
        </div>
        <Rule />
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ display: "flex" }}>
            <span style={{ width: 34 }}>NO</span>ITEM
          </span>
          <span>HRS</span>
        </div>
        <Rule dashed />
        {items.map((g, i) => (
          <div key={g.appid} style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
            <span style={{ whiteSpace: "nowrap", overflow: "hidden", display: "flex" }}>
              <span style={{ width: 34, flexShrink: 0 }}>{String(i + 1).padStart(2, "0")}</span>
              {clampName(g.name, 28).toUpperCase()}
            </span>
            <span>{fmtHours(g.hours)}</span>
          </div>
        ))}
        {rest.length > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span style={{ paddingLeft: 34 }}>+{rest.length} MORE</span>
            <span>{fmtHours(restHours)}</span>
          </div>
        )}
        <Rule dashed />
        {line("ITEM COUNT", String(v.games.length))}
        {v.totalSessions !== null && line("SESSIONS", v.totalSessions.toLocaleString("en-US"))}
        {v.streakDays !== null && line("LONGEST STREAK", `${v.streakDays}D`)}
        {v.achievements !== null && line("ACHIEVEMENTS", String(v.achievements))}
        {v.topTags[0] && line("HOUSE SPECIAL", v.topTags[0].toUpperCase())}
        <Rule />
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, fontWeight: 800 }}>
          <span>TOTAL</span>
          <span>
            {v.estimated ? "~" : ""}
            {fmtHours(v.totalHours)} HRS
          </span>
        </div>
        <Rule />
        <div style={{ textAlign: "center", marginTop: 6 }}>
          <div>STATUS: {v.status.title.toUpperCase()}</div>
          <div style={{ display: "flex", justifyContent: "center", marginTop: 12 }}>
            <Barcode value={seed + v.period.mark} color={ink} width={220} height={50} />
          </div>
          <div style={{ marginTop: 6 }}>THANK YOU FOR PLAYING</div>
          <div>NO REFUNDS ON TIME SPENT</div>
        </div>
      </div>
    </Shell>
  );
}

function Rule({ dashed }: { dashed?: boolean }) {
  return <div style={{ borderTop: `${dashed ? "1px dashed" : "2px solid"} #161616`, margin: "10px 0" }} />;
}

function zigzag(w: number): string {
  const tooth = 12;
  const pts: string[] = ["0 0", `${w}px 0`];
  const n = Math.floor(w / tooth);
  for (let i = n; i >= 0; i--) {
    const x = i * tooth;
    pts.push(`${x}px calc(100% - ${i % 2 ? 0 : 8}px)`);
  }
  return `polygon(${pts.join(",")})`;
}
