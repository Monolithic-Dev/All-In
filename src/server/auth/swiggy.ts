import { createHash, randomBytes } from "node:crypto";

export const SWIGGY_ACCESS_COOKIE = "allin_swiggy_access";
export const SWIGGY_REFRESH_COOKIE = "allin_swiggy_refresh";
export const SWIGGY_OAUTH_COOKIE = "allin_swiggy_oauth";

export function createSwiggyPkce() {
  const verifier = randomBytes(32).toString("base64url");
  return {
    verifier,
    challenge: createHash("sha256").update(verifier).digest("base64url"),
    state: randomBytes(24).toString("base64url"),
  };
}

export async function registerSwiggyClient(redirectUri: string) {
  const response = await fetch("https://mcp.swiggy.com/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_name: "AllIn",
      redirect_uris: [redirectUri],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Swiggy client registration failed (${response.status})`);
  return (await response.json()) as { client_id: string };
}

export async function exchangeSwiggyCode(code: string, verifier: string, redirectUri: string) {
  const response = await fetch("https://mcp.swiggy.com/auth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirectUri }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Swiggy token exchange failed (${response.status})`);
  return (await response.json()) as { access_token: string; refresh_token?: string; expires_in?: number };
}
