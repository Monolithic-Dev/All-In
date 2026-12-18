import { z } from "zod";
import { redeemInvite } from "@/domains/occasions/service";
import { assertSameOrigin, SESSION_COOKIE_NAME } from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";
import { computeCsrfToken } from "@/server/security/crypto";

const redeemSchema = z.object({
  inviteToken: z.string().min(10).max(256),
});

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const body = await parseJsonBody(request, redeemSchema);
    const result = await redeemInvite(body.inviteToken);

    const res = jsonResponse(
      {
        occasionId: result.occasionId,
        memberId: result.memberId,
        role: result.role,
        expiresAt: result.expiresAt,
      },
      200,
      requestId,
    );

    res.cookies.set(SESSION_COOKIE_NAME, result.sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
    });
    res.cookies.set("allin_csrf", computeCsrfToken(result.sessionToken), {
      httpOnly: false, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production",
    });

    return res;
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
