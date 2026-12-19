import { NextResponse } from "next/server";
import { buildLoginUrl } from "@/lib/openid";
import { callbackUrl, getBaseUrl } from "@/lib/baseUrl";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  return NextResponse.redirect(buildLoginUrl(callbackUrl(req), getBaseUrl(req)));
}
