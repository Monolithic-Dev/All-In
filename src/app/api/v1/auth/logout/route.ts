import { assertSameOrigin } from "@/server/http/auth";
import { errorResponse, getRequestId, jsonResponse } from "@/server/http/response";
import { requireUser, revokeUserSession, USER_COOKIE_NAME } from "@/server/http/userAuth";
import { revokeSupabaseSession, SUPABASE_ACCESS_COOKIE, SUPABASE_REFRESH_COOKIE } from "@/server/auth/supabase";
import { deleteSwiggyConnection, SWIGGY_ACCESS_COOKIE, SWIGGY_REFRESH_COOKIE, SWIGGY_OAUTH_COOKIE } from "@/server/auth/swiggy";

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const cookieHeader = request.headers.get("cookie") ?? "";
    const rawUserSession = cookieHeader
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${USER_COOKIE_NAME}=`))
      ?.slice(USER_COOKIE_NAME.length + 1);
    const rawSupabaseAccess = cookieHeader
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${SUPABASE_ACCESS_COOKIE}=`))
      ?.slice(SUPABASE_ACCESS_COOKIE.length + 1);
    let accountId: string | undefined;
    try {
      const user = await requireUser();
      accountId = user.id;
    } catch {
      // Logout remains idempotent when the account session has already expired.
    }
    await revokeUserSession(rawUserSession);
    if (accountId) await deleteSwiggyConnection(accountId);
    await revokeSupabaseSession(rawSupabaseAccess);
    const res = jsonResponse({ loggedOut: true }, 200, requestId);
    res.cookies.delete(USER_COOKIE_NAME);
    res.cookies.delete(SUPABASE_ACCESS_COOKIE);
    res.cookies.delete(SUPABASE_REFRESH_COOKIE);
    res.cookies.delete(SWIGGY_ACCESS_COOKIE);
    res.cookies.delete(SWIGGY_REFRESH_COOKIE);
    res.cookies.delete(SWIGGY_OAUTH_COOKIE);
    return res;
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
