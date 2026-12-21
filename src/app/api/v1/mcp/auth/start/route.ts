import { NextResponse } from "next/server";
import { createSwiggyPkce, encodeSwiggyOAuthSession, registerSwiggyClient, SWIGGY_OAUTH_COOKIE } from "@/server/auth/swiggy";
import { errorResponse, getRequestId } from "@/server/http/response";
import { enforceRateLimit, requestRateLimitKey } from "@/server/security/rateLimit";
import { requireUser } from "@/server/http/userAuth";

export async function GET(request: Request) {
  let user;
  try {
    user = await requireUser();
  } catch (error) {
    return errorResponse(error, getRequestId(request));
  }
  try {
    enforceRateLimit(requestRateLimitKey(request, "auth-swiggy"), 10, 15 * 60_000);
  } catch (error) {
    return errorResponse(error, getRequestId(request));
  }
  const origin = new URL(request.url).origin;
  const redirectUri = `${origin}/api/v1/mcp/auth/callback`;
  const pkce = createSwiggyPkce();
  const client = await registerSwiggyClient(redirectUri);
  const authorize = new URL("https://mcp.swiggy.com/auth/authorize");
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("client_id", client.client_id);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("code_challenge", pkce.challenge);
  authorize.searchParams.set("code_challenge_method", "S256");
  authorize.searchParams.set("state", pkce.state);
  authorize.searchParams.set("scope", "mcp:tools");
  const response = NextResponse.redirect(authorize);
  response.cookies.set(SWIGGY_OAUTH_COOKIE, encodeSwiggyOAuthSession({ userId: user.id, verifier: pkce.verifier, state: pkce.state, redirectUri }), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 600, path: "/",
  });
  return response;
}
