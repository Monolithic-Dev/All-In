import { assertSameOrigin } from "@/server/http/auth";
import { getRequestId, jsonResponse } from "@/server/http/response";
import { USER_COOKIE_NAME } from "@/server/http/userAuth";

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  assertSameOrigin(request);
  const res = jsonResponse({ loggedOut: true }, 200, requestId);
  res.cookies.delete(USER_COOKIE_NAME);
  return res;
}
