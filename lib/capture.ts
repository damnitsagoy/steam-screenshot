/**
 * Turn a fixed-size card node into a PNG Blob (1080x1920 at pixelRatio 2).
 *
 * What goes wrong with naive html-to-image use, and what this does instead:
 *  - Images: html-to-image refetches every <img> while serialising, and on
 *    Safari the first pass often comes out blank. We inline each image as a
 *    data URL ourselves first (cached across cards), so the snapshot never
 *    waits on the network and a CDN miss can't break the export.
 *  - Fonts: getFontEmbedCSS is expensive (reads and base64s every face);
 *    compute it once and reuse it for every card.
 *  - Transforms: the preview is CSS-scaled. We clone the node into an
 *    untransformed off-screen host at its design size.
 *  - Delivery: data: URLs in a new tab are blocked on iOS. Return a Blob
 *    and let the caller download it via an object URL or share it.
 */

import { proxied } from "./proxy";

const TRANSPARENT = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const imageCache = new Map<string, Promise<string>>();
let fontCss: Promise<string> | null = null;

async function fetchAsDataUrl(url: string): Promise<string> {
  const r = await fetch(url, { mode: "cors", cache: "force-cache" });
  if (!r.ok) throw new Error(String(r.status));
  const blob = await r.blob();
  return new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(blob);
  });
}

function inlineImage(src: string): Promise<string> {
  if (!src || src.startsWith("data:") || src.startsWith("blob:")) return Promise.resolve(src);
  let p = imageCache.get(src);
  if (!p) {
    const sameOrigin = src.startsWith("/") || src.startsWith(location.origin);
    // Direct first (no server bandwidth); if a CDN edge drops CORS headers,
    // retry through /api/img, which is same-origin.
    p = fetchAsDataUrl(src)
      .catch(() => (sameOrigin ? Promise.reject() : fetchAsDataUrl(proxied(src))))
      .catch(() => TRANSPARENT);
    imageCache.set(src, p);
  }
  return p;
}

export async function captureCard(node: HTMLElement, width: number, height: number, pixelRatio = 2): Promise<Blob> {
  if ("fonts" in document) await document.fonts.ready;
  const { toBlob, getFontEmbedCSS } = await import("html-to-image");

  const host = document.createElement("div");
  Object.assign(host.style, {
    position: "fixed",
    left: "-20000px",
    top: "0",
    width: `${width}px`,
    height: `${height}px`,
    pointerEvents: "none",
  });
  const clone = node.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  host.appendChild(clone);
  document.body.appendChild(host);

  try {
    await Promise.all(
      Array.from(clone.querySelectorAll("img")).map(async (img) => {
        img.src = await inlineImage(img.currentSrc || img.src);
        img.removeAttribute("srcset");
        if (!img.complete) await img.decode().catch(() => undefined);
      })
    );
    // html-to-image only embeds families used inside the node it's given;
    // use the whole page (every card is on it) so one cached CSS covers all.
    fontCss ??= getFontEmbedCSS(document.body).catch(() => "");
    const blob = await toBlob(clone, {
      width,
      height,
      pixelRatio,
      cacheBust: false,
      fontEmbedCSS: await fontCss,
    });
    if (!blob) throw new Error("Export failed");
    return blob;
  } finally {
    host.remove();
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Share sheet with files (iOS/Android → straight to Stories). */
export function canShareFiles(): boolean {
  if (typeof navigator === "undefined" || !navigator.canShare) return false;
  try {
    return navigator.canShare({ files: [new File([new Uint8Array(1)], "x.png", { type: "image/png" })] });
  } catch {
    return false;
  }
}

export async function shareFiles(files: File[], title: string): Promise<boolean> {
  try {
    await navigator.share({ files, title });
    return true;
  } catch (e) {
    // AbortError = user closed the sheet; anything else → let caller fall back
    return e instanceof DOMException && e.name === "AbortError";
  }
}

export async function zipFiles(files: File[]): Promise<Blob> {
  const { zipSync } = await import("fflate");
  const entries: Record<string, [Uint8Array, { level: 0 }]> = {};
  for (const f of files) entries[f.name] = [new Uint8Array(await f.arrayBuffer()), { level: 0 }];
  // PNGs are already compressed: store, don't deflate.
  const zipped = zipSync(entries);
  return new Blob([zipped as BlobPart], { type: "application/zip" });
}
