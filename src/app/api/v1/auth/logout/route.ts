import { assertSameOrigin } from "@/server/http/auth";
import { getRequestId, jsonResponse } from "@/server/http/response";
import { USER_COOKIE_NAME } from "@/server/http/userAuth";
import { SUPABASE_ACCESS_COOKIE, SUPABASE_REFRESH_COOKIE } from "@/server/auth/supabase";

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  assertSameOrigin(request);
  const res = jsonResponse({ loggedOut: true }, 200, requestId);
  res.cookies.delete(USER_COOKIE_NAME);
  res.cookies.delete(SUPABASE_ACCESS_COOKIE);
  res.cookies.delete(SUPABASE_REFRESH_COOKIE);
  return res;
}
