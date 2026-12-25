"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { hashString, type RankedGame } from "@/lib/wrapped";
import type { Swatch } from "./theme";

export const CARD_W = 540;
export const CARD_H = 960;

/** Fixed 540x960 frame. Exported at 2x = 1080x1920. */
export function Shell({
  id,
  sw,
  children,
  grain = true,
  style,
}: {
  id: string;
  sw: Swatch;
  children: ReactNode;
  grain?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      id={id}
      data-card
      style={{
        position: "relative",
        width: CARD_W,
        height: CARD_H,
        overflow: "hidden",
        background: sw.bg,
        color: sw.fg,
        fontFamily: "var(--font-inter), system-ui, sans-serif",
        // digits line up in lists and totals without a monospace font
        fontVariantNumeric: "tabular-nums",
        ...style,
      }}
    >
      {children}
      {grain && <Grain />}
    </div>
  );
}

/**
 * Print grain. A tiny pre-rendered noise tile (data URL) instead of an SVG
 * feTurbulence filter: filters render differently per browser inside
 * html-to-image's foreignObject, a PNG tile doesn't.
 */
let grainTile: string | null = null;
function getGrainTile(): string {
  if (grainTile) return grainTile;
  if (typeof document === "undefined") return "";
  const c = document.createElement("canvas");
  c.width = c.height = 160;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(160, 160);
  let s = 1234567;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (s * 1103515245 + 12345) >>> 0;
    const v = (s >>> 16) & 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 22;
  }
  ctx.putImageData(img, 0, 0);
  grainTile = c.toDataURL("image/png");
  return grainTile;
}

function Grain() {
  const [tile] = useState(getGrainTile);
  if (!tile) return null;
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        backgroundImage: `url(${tile})`,
        backgroundSize: "160px 160px",
        pointerEvents: "none",
        zIndex: 50,
      }}
    />
  );
}

export const font = {
  display: "var(--font-archivo), var(--font-inter), sans-serif",
  serif: "var(--font-serif), Georgia, serif",
  /** labels, small print, numbers in lists */
  label: "var(--font-label), var(--font-inter), system-ui, sans-serif",
};

/** Archivo is variable in width; 125% = extra expanded, 62% = condensed. */
export function wide(stretch: number, weight = 800): CSSProperties {
  return { fontFamily: font.display, fontStretch: `${stretch}%`, fontWeight: weight };
}

/**
 * Game artwork with a typographic fallback (custom games, delisted games,
 * or a CDN miss). crossOrigin is set from the first render so the browser
 * caches a CORS-clean copy; the exporter can then read the pixels.
 */
export function Art({
  game,
  kind,
  style,
}: {
  game: RankedGame;
  kind: "header" | "portrait" | "hero";
  style?: CSSProperties;
}) {
  const [failed, setFailed] = useState(false);
  const src = game.art?.[kind];
  if (!src || failed) return <ArtFallback game={game} style={style} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      crossOrigin="anonymous"
      decoding="async"
      onError={() => setFailed(true)}
      style={{ display: "block", objectFit: "cover", ...style }}
    />
  );
}

const FALLBACK_COLORS = ["#ff5a1f", "#2a2cff", "#d7ff3a", "#ff9ee2", "#6b36ff", "#14b37d", "#ffd34d"];

function ArtFallback({ game, style }: { game: RankedGame; style?: CSSProperties }) {
  const bg = FALLBACK_COLORS[hashString(game.name) % FALLBACK_COLORS.length];
  const initials = game.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "flex-start",
        background: bg,
        color: "#0c0c0c",
        padding: 10,
        overflow: "hidden",
        ...style,
      }}
    >
      <span style={{ ...wide(125, 900), fontSize: 44, lineHeight: 0.85, letterSpacing: "-0.04em" }}>
        {initials || "?"}
      </span>
    </div>
  );
}

/** Small uppercase label used across cards. */
export function Kicker({ children, color, style }: { children: ReactNode; color: string; style?: CSSProperties }) {
  return (
    <div
      style={{
        fontFamily: font.label,
        fontSize: 12,
        fontWeight: 500,
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        color,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Deterministic barcode bars from a string. */
export function Barcode({ value, color, height = 46, width = 180 }: { value: string; color: string; height?: number; width?: number }) {
  const h = hashString(value);
  const bars: number[] = [];
  let s = h;
  let total = 0;
  while (total < width - 4) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const w = 1 + (s % 4);
    bars.push(w);
    total += w + 1 + ((s >>> 8) % 3);
  }
  let x = 0;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      {bars.map((w, i) => {
        const gap = 1 + ((hashString(value + i) >>> 4) % 3);
        const r = <rect key={i} x={x} y={0} width={w} height={height} fill={color} />;
        x += w + gap;
        return x <= width ? r : null;
      })}
    </svg>
  );
}

/** Wrapped-style "steam wrapped 2026" footer mark. */
export function Mark({ label, color, style }: { label: string; color: string; style?: CSSProperties }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, color, ...style }}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
        <rect x="1" y="2" width="16" height="3.4" fill={color} />
        <rect x="1" y="7.3" width="11" height="3.4" fill={color} />
        <rect x="1" y="12.6" width="6" height="3.4" fill={color} />
      </svg>
      <span style={{ ...wide(112, 800), fontSize: 14, letterSpacing: "-0.01em" }}>wrapped/{label}</span>
    </div>
  );
}

export function clampName(name: string, max: number): string {
  return name.length > max ? name.slice(0, max - 1).trimEnd() + "…" : name;
}

/**
 * Font size so one line of Archivo expanded caps fits `width` px.
 * ~0.8em per character at 125% width, measured on the rendered cards.
 */
export function fitLine(text: string, max: number, width = 472, perChar = 0.8): number {
  return Math.min(max, Math.floor(width / (Math.max(1, text.length) * perChar)));
}

/** Pick a font size so a title fits on ~N lines without measuring the DOM. */
export function fitSize(text: string, base: number, perLineChars: number, minSize: number): number {
  const len = text.length;
  if (len <= perLineChars) return base;
  return Math.max(minSize, Math.round(base * Math.sqrt(perLineChars / len)));
}
