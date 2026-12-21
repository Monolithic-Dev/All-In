/**
 * @file API handler for occasion bootstrap creation (`POST /api/v1/occasions`).
 * Usage: Validates OpenAPI Create payloads, mints an HttpOnly host session cookie, and returns
 * the `{ data: { occasionId, memberId, rev, csrf }, requestId }` Boot envelope without any GET list.
 */
import { z } from "zod";
import { createOccasion } from "@/domains/occasions/service";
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
import { parseOffsetInstant } from "@/shared/time";

const BOOTSTRAP_MAX_BYTES = 8_192;

const offsetIsoSchema = z.string().refine((value) => {
  try {
    parseOffsetInstant(value);
    return true;
  } catch {
    return false;
  }
}, "Must be an ISO-8601 timestamp with explicit timezone offset.");

const createOccasionSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    areaLabel: z.string().trim().min(1).max(80),
    targetSize: z.number().int().min(2).max(12),
    startAt: offsetIsoSchema,
    originalLabel: z.string().trim().min(1).max(80).nullable().optional(),
    originalStart: offsetIsoSchema.nullable().optional(),
    approvedContext: z.literal(true),
    adultConsent: z.literal(true),
    mode: z.literal("FIXTURE"),
  })
  .strict();

/**
 * Bootstraps a new FIXTURE occasion and sets the host's HttpOnly session cookie.
 * Enforces Same-Origin, 8 KiB body limit, adult/context consent, and returns 201 Boot JSON.
 */
export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    await assertNoActiveSession(request);
    const body = await parseJsonBody(
      request,
      createOccasionSchema,
      BOOTSTRAP_MAX_BYTES,
    );
    const result = await createOccasion(body);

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
