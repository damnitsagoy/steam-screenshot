/** Public origin of the app, from NEXT_PUBLIC_BASE_URL or the request. */
export function getBaseUrl(req: Request): string {
  const fromEnv = process.env.NEXT_PUBLIC_BASE_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  const url = new URL(req.url);
  return `${url.protocol}//${url.host}`;
}

export function callbackUrl(req: Request): string {
  return `${getBaseUrl(req)}/api/auth/steam/callback`;
}
