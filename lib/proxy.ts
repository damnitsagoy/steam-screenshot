export type Range = "7d" | "2w" | "1m" | "all";

/**
 * Route a Steam image through our own /api/img proxy so the browser treats
 * it as same-origin. Steam's CDN edges sometimes drop CORS headers, which
 * makes html-to-image paint blanks on mobile.
 */
export function proxied(url: string): string {
  if (!url || url.startsWith("/") || url.startsWith("data:")) return url;
  return `/api/img?u=${encodeURIComponent(url)}`;
}
