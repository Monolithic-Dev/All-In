import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSupabaseConfig, SUPABASE_ACCESS_COOKIE, SUPABASE_PKCE_COOKIE, SUPABASE_REFRESH_COOKIE } from "@/server/auth/supabase";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const verifier = (await cookies()).get(SUPABASE_PKCE_COOKIE)?.value;
  if (!code || !verifier) return NextResponse.redirect(new URL("/login?error=oauth", request.url));

  const { url, key } = getSupabaseConfig();
  const tokenResponse = await fetch(`${url}/auth/v1/token?grant_type=pkce`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
    cache: "no-store",
  });
  if (!tokenResponse.ok) return NextResponse.redirect(new URL("/login?error=oauth", request.url));
  const tokens = (await tokenResponse.json()) as { access_token: string; refresh_token?: string; expires_in?: number };
  const response = NextResponse.redirect(new URL("/dashboard", request.url));
  response.cookies.delete(SUPABASE_PKCE_COOKIE);
  response.cookies.set(SUPABASE_ACCESS_COOKIE, tokens.access_token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: tokens.expires_in ?? 3600,
  });
  if (tokens.refresh_token) response.cookies.set(SUPABASE_REFRESH_COOKIE, tokens.refresh_token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
