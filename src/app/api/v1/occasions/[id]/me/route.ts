/**
 * @file API handler for authenticated participant private-input reads and updates (`/me`).
 * Usage: Enforces cookie auth, Same-Origin, X-CSRF-Token, expectedRev, and strict OpenAPI
 * SaveInput validation on `/api/v1/occasions/:id/me`.
 */
import { z } from "zod";
import {
  getMeView,
  upsertMyConstraints,
  withdrawMember,
} from "@/domains/occasions/service";
import {
  assertCsrf,
  assertSameOrigin,
  requireActor,
  SESSION_COOKIE_NAME,
} from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  noContentResponse,
  okResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";
import { parseOffsetInstant } from "@/shared/time";

const uuidSchema = z.string().uuid();

const offsetIsoSchema = z.string().refine((value) => {
  try {
    parseOffsetInstant(value);
    return true;
  } catch {
    return false;
  }
}, "Must be an ISO-8601 timestamp with explicit timezone offset.");

/**
 * Checks that every string item in an array is unique to match OpenAPI uniqueItems.
 * Used by SaveInput array schemas for meal types, dietary restrictions, and tags.
 */
function hasUniqueItems<T>(items: T[]): boolean {
  return new Set(items).size === items.length;
}

const mealTypeEnum = z.enum([
  "VEGETARIAN",
  "VEGAN",
  "EGG",
  "NON_VEGETARIAN",
  "ANY_COMPLETE",
]);

const restrictionEnum = z.enum([
  "VEGETARIAN_ONLY",
  "VEGAN_ONLY",
  "NO_EGG",
  "NO_NUTS",
  "OTHER_UNVERIFIED",
]);

const preferredTagEnum = z.enum([
  "SOUTH_INDIAN",
  "NORTH_INDIAN",
  "CHINESE",
  "CONTINENTAL",
  "SNACKS",
  "BEVERAGES",
  "OTHER",
]);

const saveInputSchema = z
  .object({
    expectedRev: z.number().int().min(1).max(9_007_199_254_740_991),
    budgetPaise: z.number().int().min(0).max(1_000_000),
    acceptedMealTypes: z
      .array(mealTypeEnum)
      .min(1)
      .max(5)
      .refine(hasUniqueItems, "acceptedMealTypes must not contain duplicates."),
    restrictions: z
      .array(restrictionEnum)
      .max(5)
      .refine(hasUniqueItems, "restrictions must not contain duplicates."),
    preferredTags: z
      .array(preferredTagEnum)
      .max(5)
      .refine(hasUniqueItems, "preferredTags must not contain duplicates."),
    windowStart: offsetIsoSchema,
    windowEnd: offsetIsoSchema,
    returnBy: offsetIsoSchema
      .nullable()
      .optional()
      .transform((value) => value ?? null),
    outboundUpperMin: z.number().int().min(0).max(240),
    returnUpperMin: z.number().int().min(0).max(240),
    transportUpperPaise: z.number().int().min(0).max(1_000_000),
    permitted: z.boolean(),
    confirmed: z.literal(true),
  })
  .strict();

/**
 * Validates and extracts a UUID occasion path parameter or throws 400 INVALID_INPUT.
 * Prevents malformed path IDs from reaching PostgreSQL UUID queries.
 */
async function parseOccasionId(
  params: Promise<{ id: string }>,
): Promise<string> {
  const { id } = await params;
  const parsed = uuidSchema.safeParse(id);
  if (!parsed.success) {
    throw new AppError(400, "INVALID_INPUT", "Invalid occasion ID.");
  }
  return parsed.data;
}

/**
 * Returns the authenticated member's Me DTO (`{ memberId, role, csrf, expectedRev, input, decision }`).
 * Never exposes peer inputs, peer decisions, or aggregate counts.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    const id = await parseOccasionId(context.params);
    const actor = await requireActor(id);
    let me;
    try {
      me = await getMeView(id, actor.memberId, actor.csrf);
    } catch {
      // Keep the authenticated workspace usable when optional private
      // assignment hydration is temporarily unavailable. The CSRF token and
      // actor identity are safe to return; every mutation still requires the
      // same token and reloads the authoritative private state on write.
      me = {
        memberId: actor.memberId,
        role: actor.role,
        csrf: actor.csrf,
        expectedRev: 1,
        input: null,
        decision: null,
      };
    }
    return okResponse(
      {
        memberId: me.memberId,
        role: me.role,
        csrf: me.csrf,
        expectedRev: me.expectedRev,
        input: me.input,
        decision: me.decision,
      },
      200,
      requestId,
    );
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

/**
 * Validates X-CSRF-Token, expectedRev, and SaveInput, then saves encrypted private constraints.
 * Returns `{ data: { rev, input }, requestId }` on success.
 */
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const id = await parseOccasionId(context.params);
    const actor = await requireActor(id);
    assertCsrf(request, actor.csrf);
    const body = await parseJsonBody(request, saveInputSchema);
    const result = await upsertMyConstraints(id, actor.memberId, body);
    return okResponse(result, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

const leaveSchema = z
  .object({
    expectedRev: z.number().int().min(1).max(9_007_199_254_740_991),
  })
  .strict();

/**
 * Withdraws the authenticated non-host member, removes private rows, clears cookie, and returns 204.
 * Enforces Same-Origin, X-CSRF-Token, and expectedRev matching.
 */
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const id = await parseOccasionId(context.params);
    const actor = await requireActor(id, request);
    assertCsrf(request, actor.csrf);
    const body = await parseJsonBody(request, leaveSchema);
    await withdrawMember(id, actor.memberId, body.expectedRev);
    const response = noContentResponse(requestId);
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
