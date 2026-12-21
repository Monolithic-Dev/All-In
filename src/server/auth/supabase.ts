import { createHash, randomBytes } from "node:crypto";

export const SUPABASE_ACCESS_COOKIE = "allin_supabase_access";
export const SUPABASE_REFRESH_COOKIE = "allin_supabase_refresh";
export const SUPABASE_PKCE_COOKIE = "allin_supabase_pkce";

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase Auth is not configured.");
  return { url: url.replace(/\/$/, ""), key };
}

export function createPkceVerifier() {
  return randomBytes(32).toString("base64url");
}

export function createPkceChallenge(verifier: string) {
  return createHash("sha256").update(verifier).digest("base64url");
}

export function createOAuthState() {
  return randomBytes(24).toString("base64url");
}

export type SupabaseUser = {
  id: string;
  email?: string;
  user_metadata?: { full_name?: string; name?: string; avatar_url?: string };
};

export type SupabaseTokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
};

export async function getSupabaseUser(accessToken: string) {
  const { url, key } = getSupabaseConfig();
  const response = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key, Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) return null;
  return (await response.json()) as SupabaseUser;
}

/**
 * Exchanges a Supabase refresh token for a short-lived access token. The
 * refresh token is never returned to the browser as JSON; callers set it only
 * as an HttpOnly cookie when Supabase rotates it.
 */
export async function refreshSupabaseSession(
  refreshToken: string,
): Promise<SupabaseTokenResponse | null> {
  const { url, key } = getSupabaseConfig();
  const response = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as Partial<SupabaseTokenResponse>;
  if (!payload.access_token || typeof payload.access_token !== "string") return null;
  return payload as SupabaseTokenResponse;
}

/** Revokes the current Supabase access token during an explicit sign-out. */
export async function revokeSupabaseSession(accessToken: string | undefined) {
  if (!accessToken) return;
  const { url, key } = getSupabaseConfig();
  await fetch(`${url}/auth/v1/logout`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  }).catch(() => undefined);
}
