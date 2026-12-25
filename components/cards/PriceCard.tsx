"use client";

import { formatMoney } from "@/lib/currency";
import { fmtHours, type RankedGame, type WrappedView } from "@/lib/wrapped";
import { Art, Kicker, Mark, Shell, clampName, font, wide } from "./kit";
import { swatch } from "./theme";

const ROWS = 7;

type Priced = RankedGame & { price: { hundredths: number; free: boolean } };

export function pricedGames(v: WrappedView): Priced[] {
  return v.games.filter((g): g is Priced => g.price !== null);
}

export function priceAvailable(v: WrappedView): boolean {
  return pricedGames(v).some((g) => !g.price.free);
}

/**
 * Price check: the games you played, ranked by what they cost, styled as
 * supermarket shelf labels. Each label also shows cost per hour, because
 * that's the number people actually argue about.
 */
export default function PriceCard({ v }: { v: WrappedView }) {
  const sw = swatch(v.palette, "price");
  const priced = pricedGames(v);
  const paid = priced.filter((g) => !g.price.free).sort((a, b) => b.price.hundredths - a.price.hundredths);
  const free = priced.filter((g) => g.price.free);
  const total = paid.reduce((s, g) => s + g.price.hundredths, 0);
  const paidHours = paid.reduce((s, g) => s + g.hours, 0);
  const perHour = paidHours > 0 ? total / paidHours : 0;
  const money = (h: number) => formatMoney(h, v.region);
  // Best value: cheapest per hour among games with real playtime.
  const best = paid
    .filter((g) => g.hours >= 1)
    .sort((a, b) => a.price.hundredths / a.hours - b.price.hundredths / b.hours)[0];

  return (
    <Shell id="card-price" sw={sw}>
      <div style={{ position: "absolute", left: 34, right: 34, top: 34, display: "flex", justifyContent: "space-between" }}>
        <Mark label={v.period.mark} color={sw.fg} />
        <Kicker color={sw.muted}>price check</Kicker>
      </div>

      <div style={{ position: "absolute", left: 34, right: 34, top: 78 }}>
        <div style={{ ...wide(125, 900), fontSize: 46, lineHeight: 0.9, letterSpacing: "-0.03em", textTransform: "uppercase" }}>
          Price check
        </div>
        <div style={{ fontFamily: font.serif, fontStyle: "italic", fontSize: 22, marginTop: 8, color: sw.muted }}>
          My {v.period.label} games, most expensive first.
        </div>
      </div>

      <div style={{ position: "absolute", left: 34, right: 34, top: 184, display: "flex", flexDirection: "column", gap: 8 }}>
        {paid.slice(0, ROWS).map((g, i) => (
          <Label key={g.appid} g={g} rank={i + 1} money={money} accent={sw.accent} />
        ))}
      </div>

      {/* Big total, like the price on an end-of-aisle sign */}
      <div style={{ position: "absolute", left: 34, right: 34, bottom: 34, borderTop: `3px solid ${sw.fg}`, paddingTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
          <div>
            <Kicker color={sw.muted}>Shelf value, {paid.length} paid games</Kicker>
            <div style={{ ...wide(70, 900), fontSize: total >= 1e9 ? 48 : 58, lineHeight: 0.9, letterSpacing: "-0.04em", marginTop: 6 }}>
              {money(total)}
            </div>
          </div>
          <div style={{ textAlign: "right", fontFamily: font.label, fontSize: 12, lineHeight: 1.5 }}>
            {perHour > 0 && <div>{money(perHour)} / HOUR</div>}
            {free.length > 0 && <div>+{free.length} FREE GAMES</div>}
          </div>
        </div>
        {best && (
          <div style={{ fontFamily: font.label, fontSize: 11, marginTop: 10, color: sw.muted, textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Best value: {clampName(best.name, 26)}, {money(best.price.hundredths / best.hours)} an hour
          </div>
        )}
        <div style={{ fontFamily: font.label, fontSize: 9, marginTop: 6, color: sw.muted, letterSpacing: "0.06em" }}>
          FULL STEAM PRICE TODAY, NOT WHAT I PAID
        </div>
      </div>
    </Shell>
  );
}

function Label({ g, rank, money, accent }: { g: Priced; rank: number; money: (h: number) => string; accent: string }) {
  const perHour = g.hours > 0 ? g.price.hundredths / g.hours : 0;
  const top = rank === 1;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "stretch",
        background: "#ffffff",
        color: "#141414",
        height: 70,
        boxShadow: "0 2px 0 rgba(0,0,0,0.18)",
      }}
    >
      <div
        style={{
          width: 34,
          background: top ? accent : "#141414",
          color: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...wide(80, 900),
          fontSize: 20,
        }}
      >
        {rank}
      </div>
      <Art game={g} kind="header" style={{ width: 120, height: 70, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0, padding: "8px 10px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <div style={{ ...wide(95, 800), fontSize: 15, lineHeight: 1.05, letterSpacing: "-0.01em" }}>{clampName(g.name, 30)}</div>
        <div style={{ fontFamily: font.label, fontSize: 10, color: "rgba(20,20,20,0.6)" }}>
          {fmtHours(g.hours)}H PLAYED, {money(perHour)}/H
        </div>
      </div>
      <div
        style={{
          padding: "0 10px",
          display: "flex",
          alignItems: "center",
          borderLeft: "2px dashed rgba(20,20,20,0.25)",
          ...wide(70, 900),
          fontSize: 24,
          letterSpacing: "-0.02em",
          color: top ? accent : "#141414",
          whiteSpace: "nowrap",
        }}
      >
        {money(g.price.hundredths)}
      </div>
    </div>
  );
}
