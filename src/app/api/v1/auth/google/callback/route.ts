import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSupabaseConfig, getSupabaseUser, SUPABASE_ACCESS_COOKIE, SUPABASE_PKCE_COOKIE, SUPABASE_REFRESH_COOKIE } from "@/server/auth/supabase";
import {
  createUserSession,
  syncSupabaseUserAccount,
  USER_COOKIE_NAME,
  USER_SESSION_TTL_SECONDS,
} from "@/server/http/userAuth";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const returnedState = requestUrl.searchParams.get("state");
  const rawCookie = (await cookies()).get(SUPABASE_PKCE_COOKIE)?.value;
  if (!code || !rawCookie) return NextResponse.redirect(new URL("/login?error=oauth", request.url));

  let verifier: string | undefined;
  let expectedState: string | undefined;
  try {
    const parsed = JSON.parse(rawCookie) as { verifier?: string; state?: string };
    verifier = parsed.verifier;
    expectedState = parsed.state;
  } catch {
    // A pre-state cookie is not trusted for a production callback.
    return NextResponse.redirect(new URL("/login?error=oauth_state", request.url));
  }
  if (!verifier || !expectedState || !returnedState || returnedState !== expectedState) {
    return NextResponse.redirect(new URL("/login?error=oauth_state", request.url));
  }

  const { url, key } = getSupabaseConfig();
  const tokenResponse = await fetch(`${url}/auth/v1/token?grant_type=pkce`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
    cache: "no-store",
  });
  if (!tokenResponse.ok) return NextResponse.redirect(new URL("/login?error=oauth", request.url));
  try {
    const tokens = (await tokenResponse.json()) as { access_token: string; refresh_token?: string; expires_in?: number };
    const supabaseUser = await getSupabaseUser(tokens.access_token);
    if (!supabaseUser) return NextResponse.redirect(new URL("/login?error=oauth_user", request.url));
    const account = await syncSupabaseUserAccount(supabaseUser);
    const userSession = await createUserSession(account.id);
    const response = NextResponse.redirect(new URL("/dashboard", request.url));
    response.cookies.delete(SUPABASE_PKCE_COOKIE);
    response.cookies.set(USER_COOKIE_NAME, userSession.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: USER_SESSION_TTL_SECONDS,
    });
    response.cookies.set(SUPABASE_ACCESS_COOKIE, tokens.access_token, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: tokens.expires_in ?? 3600,
    });
    if (tokens.refresh_token) response.cookies.set(SUPABASE_REFRESH_COOKIE, tokens.refresh_token, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch {
    return NextResponse.redirect(new URL("/login?error=oauth_sync", request.url));
  }
}
