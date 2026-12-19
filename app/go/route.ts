import { NextResponse } from "next/server";
import { resolveSteamId } from "@/lib/steam";

/** /go?q=<SteamID64 | profile URL | vanity name> → /wrapped/<id> */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").slice(0, 200);
  const id = await resolveSteamId(q);
  if (!id) return NextResponse.redirect(new URL("/?lookup=failed", url.origin));
  return NextResponse.redirect(new URL(`/wrapped/${id}`, url.origin));
}
