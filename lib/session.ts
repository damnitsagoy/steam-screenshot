import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "srr_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

function getSecret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters)");
  return s;
}

function sign(value: string): string {
  return createHmac("sha256", getSecret()).update(value).digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

/**
 * "<steamid>.<issuedAt>.<sig>". The issue time is signed too, so the
 * server enforces expiry itself instead of trusting the browser to drop an
 * old cookie (a copied cookie used to stay valid forever).
 */
export function encodeSession(steamId: string, now = Date.now()): string {
  const payload = `${steamId}.${Math.floor(now / 1000)}`;
  return `${payload}.${sign(payload)}`;
}

export function decodeSession(raw: string | undefined, now = Date.now()): string | null {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  const [id, iat, sig] = parts;
  if (!/^\d{17}$/.test(id) || !/^\d+$/.test(iat)) return null;
  if (!safeEqualHex(sig, sign(`${id}.${iat}`))) return null;
  if (now / 1000 - Number(iat) > MAX_AGE_SECONDS) return null;
  return id;
}

export async function setSessionCookie(steamId: string) {
  const jar = await cookies();
  jar.set(COOKIE_NAME, encodeSession(steamId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
}

export async function getSessionSteamId(): Promise<string | null> {
  const jar = await cookies();
  try {
    return decodeSession(jar.get(COOKIE_NAME)?.value);
  } catch {
    return null; // missing secret shouldn't take the landing page down
  }
}
