/**
 * Minimal Steam OpenID 2.0 helper.
 *
 *  1. Redirect the user to buildLoginUrl(returnTo, realm).
 *  2. Steam redirects back with openid.* params.
 *  3. verifyCallback() asks Steam to confirm them and returns the SteamID64.
 */

const STEAM_OPENID_ENDPOINT = "https://steamcommunity.com/openid/login";

export function buildLoginUrl(returnTo: string, realm: string): string {
  const params = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": returnTo,
    "openid.realm": realm,
    "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
    "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
  });
  return `${STEAM_OPENID_ENDPOINT}?${params.toString()}`;
}

/**
 * Returns the SteamID64 if Steam confirms the assertion, otherwise null.
 * `expectedReturnTo` must be the exact callback URL we sent: without that
 * check, an assertion issued for some other site's realm could be replayed
 * against ours.
 */
export async function verifyCallback(params: URLSearchParams, expectedReturnTo: string): Promise<string | null> {
  if (params.get("openid.mode") !== "id_res") return null;
  if (params.get("openid.op_endpoint") !== STEAM_OPENID_ENDPOINT) return null;
  const returnTo = params.get("openid.return_to") ?? "";
  if (returnTo.split("?")[0] !== expectedReturnTo) return null;

  const claimedId = params.get("openid.claimed_id") ?? "";
  if (claimedId !== params.get("openid.identity")) return null;
  const match = claimedId.match(/^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/);
  if (!match) return null;

  const body = new URLSearchParams();
  for (const [k, v] of params.entries()) if (k.startsWith("openid.")) body.set(k, v);
  body.set("openid.mode", "check_authentication");

  try {
    const res = await fetch(STEAM_OPENID_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const text = await res.text();
    return /(^|\n)is_valid\s*:\s*true/i.test(text) ? match[1] : null;
  } catch {
    return null;
  }
}
