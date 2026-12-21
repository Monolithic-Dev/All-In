import { NextResponse } from "next/server";
import { createOAuthState, createPkceChallenge, createPkceVerifier, getSupabaseConfig, SUPABASE_PKCE_COOKIE } from "@/server/auth/supabase";
import { errorResponse, getRequestId } from "@/server/http/response";
import { enforceRateLimit, requestRateLimitKey } from "@/server/security/rateLimit";

export async function GET(request: Request) {
  try {
    enforceRateLimit(requestRateLimitKey(request, "auth-google"), 10, 15 * 60_000);
  } catch (error) {
    return errorResponse(error, getRequestId(request));
  }
  const { url, key } = getSupabaseConfig();
  const origin = new URL(request.url).origin;
  const redirectTo = `${origin}/api/v1/auth/google/callback`;
  const verifier = createPkceVerifier();
  const state = createOAuthState();
  const authorize = new URL(`${url}/auth/v1/authorize`);
  authorize.searchParams.set("provider", "google");
  authorize.searchParams.set("redirect_to", redirectTo);
  authorize.searchParams.set("code_challenge", createPkceChallenge(verifier));
  authorize.searchParams.set("code_challenge_method", "s256");
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("apikey", key);

  const response = NextResponse.redirect(authorize);
  response.cookies.set(SUPABASE_PKCE_COOKIE, JSON.stringify({ verifier, state }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 600,
    path: "/",
  });
  return response;
}
