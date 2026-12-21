import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { exchangeSwiggyCode, SWIGGY_ACCESS_COOKIE, SWIGGY_OAUTH_COOKIE, SWIGGY_REFRESH_COOKIE } from "@/server/auth/swiggy";
import { errorResponse, getRequestId } from "@/server/http/response";
import { enforceRateLimit, requestRateLimitKey } from "@/server/security/rateLimit";

export async function GET(request: Request) {
  try {
    enforceRateLimit(requestRateLimitKey(request, "auth-swiggy-callback"), 10, 15 * 60_000);
  } catch (error) {
    return errorResponse(error, getRequestId(request));
  }
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const raw = (await cookies()).get(SWIGGY_OAUTH_COOKIE)?.value;
  if (!code || !state || !raw) return NextResponse.redirect(new URL("/integrations?error=swiggy_oauth", request.url));
  const session = JSON.parse(raw) as { verifier: string; state: string; redirectUri: string };
  if (session.state !== state) return NextResponse.redirect(new URL("/integrations?error=swiggy_state", request.url));
  try {
    const tokens = await exchangeSwiggyCode(code, session.verifier, session.redirectUri);
    const response = NextResponse.redirect(new URL("/integrations?connected=swiggy", request.url));
    response.cookies.delete(SWIGGY_OAUTH_COOKIE);
    response.cookies.set(SWIGGY_ACCESS_COOKIE, tokens.access_token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: tokens.expires_in ?? 432000, path: "/" });
    if (tokens.refresh_token) response.cookies.set(SWIGGY_REFRESH_COOKIE, tokens.refresh_token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 30, path: "/" });
    return response;
  } catch {
    return NextResponse.redirect(new URL("/integrations?error=swiggy_token", request.url));
  }
}
