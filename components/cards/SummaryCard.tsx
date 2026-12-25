"use client";

import { fmtHours, type WrappedView } from "@/lib/wrapped";
import { Art, Kicker, Mark, Shell, clampName, font, wide } from "./kit";
import { swatch } from "./theme";

/** The share card: everything on one slide, Wrapped-summary style. */
export default function SummaryCard({ v }: { v: WrappedView }) {
  const sw = swatch(v.palette, "summary");
  const top = v.games.slice(0, 5);
  const g1 = top[0];
  return (
    <Shell id="card-summary" sw={sw}>
      <div style={{ position: "absolute", left: 34, right: 34, top: 34, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Mark label={v.period.mark} color={sw.fg} />
        <Kicker color={sw.muted}>{v.name}</Kicker>
      </div>

      {/* Art block: #1 portrait with a solid offset shadow in the accent. */}
      <div style={{ position: "absolute", left: 34, top: 88, width: 472, height: 330, display: "flex", gap: 16 }}>
        <div style={{ position: "relative", width: 220, height: 330 }}>
          <div style={{ position: "absolute", left: 10, top: 10, width: 220, height: 330, background: sw.accent }} />
          <Art game={g1} kind="portrait" style={{ position: "absolute", left: 0, top: 0, width: 220, height: 330 }} />
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", paddingLeft: 8 }}>
          <Kicker color={sw.muted}>Hours played</Kicker>
          <div style={{ ...wide(70, 900), fontSize: 104, lineHeight: 0.82, letterSpacing: "-0.05em", color: sw.accent, marginTop: 6 }}>
            {v.estimated ? "~" : ""}
            {fmtHours(v.totalHours)}
          </div>
          <Kicker color={sw.muted} style={{ marginTop: 22 }}>
            Status
          </Kicker>
          <div style={{ ...wide(110, 800), fontSize: 22, lineHeight: 1.05, marginTop: 4, letterSpacing: "-0.02em" }}>{v.status.title}</div>
        </div>
      </div>

      <div style={{ position: "absolute", left: 34, right: 34, top: 452, display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 22 }}>
        <div>
          <Kicker color={sw.muted}>Top games</Kicker>
          <ol style={{ listStyle: "none", margin: "10px 0 0", padding: 0 }}>
            {top.map((g, i) => (
              <li key={g.appid} style={{ display: "flex", gap: 10, alignItems: "baseline", marginBottom: 9 }}>
                <span style={{ fontFamily: font.label, fontSize: 14, color: sw.muted, width: 18 }}>{i + 1}</span>
                <span style={{ ...wide(100, 750), fontSize: 20, lineHeight: 1.1, letterSpacing: "-0.015em" }}>{clampName(g.name, 22)}</span>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <Kicker color={sw.muted}>Top genres</Kicker>
          <div style={{ marginTop: 10 }}>
            {(v.topTags.length ? v.topTags : ["—"]).map((t) => (
              <div key={t} style={{ ...wide(100, 750), fontSize: 20, lineHeight: 1.1, marginBottom: 9, letterSpacing: "-0.015em" }}>
                {t}
              </div>
            ))}
          </div>
        </div>
      </div>

      {top.length > 1 && (
        <div style={{ position: "absolute", left: 34, right: 34, top: 704, display: "flex", gap: 10 }}>
          {top.slice(1, 5).map((g, i) => (
            <div key={g.appid} style={{ position: "relative", width: 110, height: 52, outline: `1px solid ${sw.muted}` }}>
              <Art game={g} kind="header" style={{ width: 110, height: 52 }} />
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  background: sw.bg,
                  color: sw.fg,
                  fontFamily: font.label,
                  fontSize: 10,
                  padding: "1px 4px",
                }}
              >
                {i + 2}
              </span>
            </div>
          ))}
        </div>
      )}

      <div
        style={{
          position: "absolute",
          left: 34,
          right: 34,
          bottom: 34,
          display: "grid",
          gridTemplateColumns: "repeat(3,1fr)",
          borderTop: `2px solid ${sw.fg}`,
          paddingTop: 14,
        }}
      >
        <Mini label="Games" value={String(v.games.length)} />
        <Mini label={v.newGames ? "New to you" : "Sessions"} value={v.newGames ? String(v.newGames) : v.totalSessions ? v.totalSessions.toLocaleString("en-US") : "—"} />
        <Mini label={v.streakDays ? "Day streak" : "Top game share"} value={v.streakDays ? String(v.streakDays) : `${Math.round((g1?.share ?? 0) * 100)}%`} />
      </div>
    </Shell>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ ...wide(90, 900), fontSize: 36, lineHeight: 1, letterSpacing: "-0.03em" }}>{value}</div>
      <div style={{ fontFamily: font.label, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.1em", opacity: 0.6, marginTop: 6 }}>{label}</div>
    </div>
  );
}
