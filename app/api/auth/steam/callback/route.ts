import { NextResponse } from "next/server";
import { verifyCallback } from "@/lib/openid";
import { setSessionCookie } from "@/lib/session";
import { callbackUrl, getBaseUrl } from "@/lib/baseUrl";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const base = getBaseUrl(req);
  const steamId = await verifyCallback(url.searchParams, callbackUrl(req));
  if (!steamId) return NextResponse.redirect(new URL("/?auth=failed", base));

  await setSessionCookie(steamId);
  return NextResponse.redirect(new URL(`/wrapped/${steamId}`, base));
}
