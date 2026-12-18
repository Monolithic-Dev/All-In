import { NextResponse } from "next/server";
import { createPkceChallenge, createPkceVerifier, getSupabaseConfig, SUPABASE_PKCE_COOKIE } from "@/server/auth/supabase";

export async function GET(request: Request) {
  const { url, key } = getSupabaseConfig();
  const origin = new URL(request.url).origin;
  const redirectTo = `${origin}/api/v1/auth/google/callback`;
  const verifier = createPkceVerifier();
  const authorize = new URL(`${url}/auth/v1/authorize`);
  authorize.searchParams.set("provider", "google");
  authorize.searchParams.set("redirect_to", redirectTo);
  authorize.searchParams.set("code_challenge", createPkceChallenge(verifier));
  authorize.searchParams.set("code_challenge_method", "s256");
  authorize.searchParams.set("apikey", key);

  const response = NextResponse.redirect(authorize);
  response.cookies.set(SUPABASE_PKCE_COOKIE, verifier, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    path: "/",
  });
  return response;
}
