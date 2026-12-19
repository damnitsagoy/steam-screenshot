import type { PaletteKey } from "@/lib/wrapped";

export type CardKey =
  | "intro"
  | "hours"
  | "top"
  | "months"
  | "status"
  | "summary"
  | "trading"
  | "receipt"
  | "editorial"
  | "wall"
  | "price"
  | "timeline";

export type Swatch = { bg: string; fg: string; accent: string; muted: string };

/**
 * Flat, printed colour pairs: one strong ground, one ink, one spot colour.
 * "loud" changes colour every slide like a Wrapped story; "ink" is
 * black-and-cream with a red spot; "steam" uses the client's blues.
 */
const LOUD: Record<CardKey, Swatch> = {
  intro: { bg: "#2a2cff", fg: "#ffd3ee", accent: "#d7ff3a", muted: "rgba(255,211,238,0.7)" },
  hours: { bg: "#d7ff3a", fg: "#0c0c0c", accent: "#2a2cff", muted: "rgba(12,12,12,0.62)" },
  top: { bg: "#0c0c0c", fg: "#f4f0e6", accent: "#ff5a1f", muted: "rgba(244,240,230,0.6)" },
  months: { bg: "#ff5a1f", fg: "#1a0905", accent: "#fff1e4", muted: "rgba(26,9,5,0.62)" },
  status: { bg: "#ff9ee2", fg: "#16091a", accent: "#2a2cff", muted: "rgba(22,9,26,0.62)" },
  summary: { bg: "#0c0c0c", fg: "#f4f0e6", accent: "#d7ff3a", muted: "rgba(244,240,230,0.58)" },
  trading: { bg: "#6b36ff", fg: "#17113a", accent: "#ffd34d", muted: "rgba(23,17,58,0.6)" },
  receipt: { bg: "#e4ded1", fg: "#141414", accent: "#141414", muted: "rgba(20,20,20,0.55)" },
  editorial: { bg: "#f2ece0", fg: "#121212", accent: "#e1251b", muted: "rgba(18,18,18,0.6)" },
  wall: { bg: "#0c0c0c", fg: "#f4f0e6", accent: "#ff9ee2", muted: "rgba(244,240,230,0.58)" },
  price: { bg: "#ffd34d", fg: "#141414", accent: "#e1251b", muted: "rgba(20,20,20,0.62)" },
  timeline: { bg: "#2a2cff", fg: "#f4f0e6", accent: "#d7ff3a", muted: "rgba(244,240,230,0.66)" },
};

const INK_A: Swatch = { bg: "#f2ece0", fg: "#121212", accent: "#e1251b", muted: "rgba(18,18,18,0.58)" };
const INK_B: Swatch = { bg: "#121212", fg: "#f2ece0", accent: "#e1251b", muted: "rgba(242,236,224,0.58)" };
const INK: Record<CardKey, Swatch> = {
  intro: INK_B,
  hours: INK_A,
  top: INK_B,
  months: INK_A,
  status: INK_B,
  summary: INK_B,
  trading: { ...INK_A, bg: "#121212" },
  receipt: { bg: "#d9d3c6", fg: "#121212", accent: "#121212", muted: "rgba(18,18,18,0.55)" },
  editorial: INK_A,
  wall: INK_B,
  price: { ...INK_A, bg: "#d9d3c6" },
  timeline: INK_A,
};

const STEAM_A: Swatch = { bg: "#0f1923", fg: "#e7f1f8", accent: "#66c0f4", muted: "rgba(231,241,248,0.58)" };
const STEAM_B: Swatch = { bg: "#66c0f4", fg: "#0a1520", accent: "#ffffff", muted: "rgba(10,21,32,0.62)" };
const STEAM: Record<CardKey, Swatch> = {
  intro: STEAM_A,
  hours: STEAM_B,
  top: STEAM_A,
  months: { ...STEAM_A, bg: "#1b2838" },
  status: STEAM_B,
  summary: STEAM_A,
  trading: { bg: "#1b2838", fg: "#0a1520", accent: "#66c0f4", muted: "rgba(10,21,32,0.6)" },
  receipt: { bg: "#c7d5e0", fg: "#0a1520", accent: "#0a1520", muted: "rgba(10,21,32,0.55)" },
  editorial: { bg: "#e7f1f8", fg: "#0a1520", accent: "#1a9fff", muted: "rgba(10,21,32,0.6)" },
  wall: STEAM_A,
  price: { ...STEAM_B, accent: "#0a1520" },
  timeline: STEAM_B,
};

export const PALETTES: Record<PaletteKey, { label: string; cards: Record<CardKey, Swatch> }> = {
  loud: { label: "Loud", cards: LOUD },
  ink: { label: "Ink", cards: INK },
  steam: { label: "Steam", cards: STEAM },
};

export function swatch(p: PaletteKey, k: CardKey): Swatch {
  return PALETTES[p].cards[k];
}
