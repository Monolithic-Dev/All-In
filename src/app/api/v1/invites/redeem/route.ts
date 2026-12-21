/**
 * @file API handler for redeeming single-use occasion invite tokens (`POST /api/v1/invites/redeem`).
 * Usage: Validates OpenAPI Redeem `{ token, adultConsent: true }` payloads, issues an HttpOnly
 * participant session cookie, and returns the 201 Boot envelope.
 */
import { z } from "zod";
import { redeemInvite } from "@/domains/occasions/service";
import {
  assertNoActiveSession,
  assertSameOrigin,
  SESSION_COOKIE_NAME,
} from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  okResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const REDEEM_MAX_BYTES = 8_192;

const redeemSchema = z
  .object({
    token: z.string().min(1).max(128),
    adultConsent: z.literal(true),
  })
  .strict();

/**
 * Redeems a single-use invite token with explicit adult consent and returns 201 Boot JSON.
 * Enforces Same-Origin, 8 KiB body cap, and sets the HttpOnly session cookie on success.
 */
export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    await assertNoActiveSession(request);
    const body = await parseJsonBody(request, redeemSchema, REDEEM_MAX_BYTES);
    const result = await redeemInvite(body);

    const res = okResponse(
      {
        occasionId: result.occasionId,
        memberId: result.memberId,
        rev: result.rev,
        csrf: result.csrf,
      },
      201,
      requestId,
    );

    res.cookies.set(SESSION_COOKIE_NAME, result.sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24,
    });

    return res;
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
