import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { decodeSwiggyOAuthSession, exchangeSwiggyCode, saveSwiggyConnection, SWIGGY_ACCESS_COOKIE, SWIGGY_OAUTH_COOKIE, SWIGGY_REFRESH_COOKIE } from "@/server/auth/swiggy";
import { errorResponse, getRequestId } from "@/server/http/response";
import { enforceRateLimit, requestRateLimitKey } from "@/server/security/rateLimit";
import { requireUser } from "@/server/http/userAuth";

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
  const session = decodeSwiggyOAuthSession(raw);
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.redirect(new URL("/integrations?error=swiggy_auth", request.url));
  }
  if (!session || session.userId !== user.id || session.state !== state) {
    return NextResponse.redirect(new URL("/integrations?error=swiggy_state", request.url));
  }
  try {
    const tokens = await exchangeSwiggyCode(code, session.verifier, session.redirectUri);
    await saveSwiggyConnection(user.id, tokens);
    const response = NextResponse.redirect(new URL("/integrations?connected=swiggy", request.url));
    response.cookies.delete(SWIGGY_OAUTH_COOKIE);
    response.cookies.delete(SWIGGY_ACCESS_COOKIE);
    response.cookies.delete(SWIGGY_REFRESH_COOKIE);
    return response;
  } catch {
    return NextResponse.redirect(new URL("/integrations?error=swiggy_token", request.url));
  }
}
