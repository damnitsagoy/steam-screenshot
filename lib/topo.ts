/**
 * "Topography of your year": a contour map where every peak is a game.
 * Peak height and width grow with that game's hours, positions are seeded
 * by appid so the same library always draws the same map.
 *
 * Drawn once into a canvas and returned as a PNG data URL, which keeps the
 * card DOM small (no 100 KB SVG paths) and exports cleanly.
 */

import { hashString } from "./wrapped";

export type Peak = { x: number; y: number; h: number; r: number; label?: string };

export function makePeaks(
  games: { appid: number; share: number; name: string; hours: number }[],
  seed: string,
  w: number,
  h: number
): Peak[] {
  const peaks: Peak[] = [];
  const boxes: [number, number, number, number][] = [];
  const top = games.slice(0, 9);
  top.forEach((g, i) => {
    const rnd = mulberry32(hashString(`${seed}:${g.appid}`));
    const labelled = i < 3;
    // Same rule HoursCard uses: labels on the right half point left.
    const labelW = (Math.min(g.name.length, 20) + 9) * 7.2 + 26;
    const boxFor = (x: number, y: number): [number, number, number, number] =>
      x > w * 0.52 ? [x - labelW, y - 14, x, y + 14] : [x, y - 14, x + labelW, y + 14];
    let x = 0,
      y = 0;
    for (let tries = 0; tries < 120; tries++) {
      x = w * (0.14 + rnd() * 0.72);
      y = h * (0.14 + rnd() * 0.5);
      const spaced = peaks.every((p) => Math.hypot(p.x - x, p.y - y) > w * 0.2);
      const b = boxFor(x, y);
      const clear = !labelled || boxes.every((o) => b[2] + 8 < o[0] || o[2] + 8 < b[0] || b[3] + 6 < o[1] || o[3] + 6 < b[1]);
      if (spaced && clear) break;
    }
    if (labelled) boxes.push(boxFor(x, y));
    const weight = Math.sqrt(Math.max(g.share, 0.02));
    peaks.push({
      x,
      y,
      h: 0.25 + weight * 1.4,
      r: w * (0.1 + weight * 0.32),
      label: labelled ? g.name : undefined,
    });
  });
  return peaks;
}

export function drawTopo(opts: {
  width: number;
  height: number;
  scale: number;
  peaks: Peak[];
  seed: number;
  color: string;
  levels?: number;
  lineWidth?: number;
}): string {
  const { width: W, height: H, scale, peaks, color } = opts;
  const levels = opts.levels ?? 22;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);

  // Height field on a grid.
  const cell = 5;
  const cols = Math.ceil(W / cell) + 1;
  const rows = Math.ceil(H / cell) + 1;
  const field = new Float32Array(cols * rows);
  const noise = valueNoise(opts.seed);
  let max = 0;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = i * cell,
        y = j * cell;
      let v = 0;
      for (const p of peaks) {
        const d2 = ((x - p.x) ** 2 + (y - p.y) ** 2) / (p.r * p.r);
        v += p.h * Math.exp(-d2);
      }
      // Gentle terrain so the valleys aren't empty.
      v += 0.18 * fbm(noise, x / 180, y / 180) + 0.05 * fbm(noise, x / 60 + 9, y / 60 - 4);
      field[j * cols + i] = v;
      if (v > max) max = v;
    }
  }

  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Marching squares, linear interpolation along the cell edges.
  for (let L = 1; L <= levels; L++) {
    const t = (L / (levels + 1)) * max;
    const major = L % 5 === 0;
    ctx.lineWidth = (opts.lineWidth ?? 1.1) * (major ? 1.9 : 1);
    ctx.globalAlpha = major ? 1 : 0.78;
    ctx.beginPath();
    for (let j = 0; j < rows - 1; j++) {
      for (let i = 0; i < cols - 1; i++) {
        const a = field[j * cols + i];
        const b = field[j * cols + i + 1];
        const c = field[(j + 1) * cols + i + 1];
        const d = field[(j + 1) * cols + i];
        const idx = (a > t ? 8 : 0) | (b > t ? 4 : 0) | (c > t ? 2 : 0) | (d > t ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        const x0 = i * cell,
          y0 = j * cell;
        const top: [number, number] = [x0 + cell * lerpT(a, b, t), y0];
        const right: [number, number] = [x0 + cell, y0 + cell * lerpT(b, c, t)];
        const bottom: [number, number] = [x0 + cell * lerpT(d, c, t), y0 + cell];
        const left: [number, number] = [x0, y0 + cell * lerpT(a, d, t)];
        const seg = (p: [number, number], q: [number, number]) => {
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(q[0], q[1]);
        };
        switch (idx) {
          case 1: case 14: seg(left, bottom); break;
          case 2: case 13: seg(bottom, right); break;
          case 3: case 12: seg(left, right); break;
          case 4: case 11: seg(top, right); break;
          case 5: seg(left, top); seg(bottom, right); break;
          case 6: case 9: seg(top, bottom); break;
          case 7: case 8: seg(left, top); break;
          case 10: seg(left, bottom); seg(top, right); break;
        }
      }
    }
    ctx.stroke();
  }
  return canvas.toDataURL("image/png");
}

function lerpT(a: number, b: number, t: number): number {
  const d = b - a;
  return d === 0 ? 0.5 : Math.min(1, Math.max(0, (t - a) / d));
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(seed: number) {
  const rnd = mulberry32(seed);
  const perm = new Float32Array(256 * 256);
  for (let i = 0; i < perm.length; i++) perm[i] = rnd();
  const at = (x: number, y: number) => perm[((y & 255) << 8) | (x & 255)];
  return (x: number, y: number) => {
    const xi = Math.floor(x),
      yi = Math.floor(y);
    const xf = x - xi,
      yf = y - yi;
    const u = xf * xf * (3 - 2 * xf),
      v = yf * yf * (3 - 2 * yf);
    const a = at(xi, yi),
      b = at(xi + 1, yi),
      c = at(xi, yi + 1),
      d = at(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

function fbm(n: (x: number, y: number) => number, x: number, y: number): number {
  let s = 0,
    amp = 0.5,
    f = 1;
  for (let o = 0; o < 4; o++) {
    s += amp * n(x * f, y * f);
    amp *= 0.5;
    f *= 2;
  }
  return s;
}

/**
 * One ridgeline per month (the Unknown Pleasures look): each game's hours
 * that month become a smooth bump at a fixed x position for that game.
 * Returns raw heights; the caller scales every month by the same factor so
 * months stay comparable (clipping each month made them all look alike).
 */
export const RIDGE_STEPS = 140;

export function ridgeValues(
  bumps: { pos: number; amp: number; width: number }[],
  width: number,
  seed: number
): number[] {
  const rnd = mulberry32(seed);
  const peak = Math.max(1e-6, ...bumps.map((b) => b.amp));
  // Low, smoothed texture so quiet stretches still read as a line.
  const tex = Array.from({ length: RIDGE_STEPS + 1 }, () => rnd());
  const out: number[] = [];
  for (let k = 0; k <= RIDGE_STEPS; k++) {
    const x = (k / RIDGE_STEPS) * width;
    const edge = Math.sin((k / RIDGE_STEPS) * Math.PI) ** 1.2; // fade the ends
    let y = 0;
    for (const b of bumps) y += b.amp * Math.exp(-(((x - b.pos * width) / b.width) ** 2));
    const t = (tex[Math.max(0, k - 1)] + tex[k] + tex[Math.min(RIDGE_STEPS, k + 1)]) / 3;
    out.push(y * edge + t * 0.07 * peak * edge);
  }
  return out;
}

export function ridgePath(values: number[], width: number, scale: number): { line: string; fill: string } {
  const n = values.length - 1;
  const line = values
    .map((v, k) => `${k ? "L" : "M"}${((k / n) * width).toFixed(1)} ${(-Math.max(0, v) * scale).toFixed(1)}`)
    .join("");
  return { line, fill: `${line}L${width} 2L0 2Z` };
}
