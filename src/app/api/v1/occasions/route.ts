import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { cookies } from "next/headers";
import { z } from "zod";
import { createOccasion } from "@/domains/occasions/service";
import { getDb } from "@/server/db";
import { occasion, session } from "@/server/db/schema";
import { assertSameOrigin, SESSION_COOKIE_NAME } from "@/server/http/auth";
import { computeCsrfToken, sha256 } from "@/server/security/crypto";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

const createOccasionSchema = z.object({
  title: z.string().trim().min(2).max(80),
  areaLabel: z.string().trim().min(2).max(80),
  targetSize: z.number().int().min(2).max(12),
  plannedStartIso: z.string().datetime(),
  approvedContext: z.literal(true),
});

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    const rawToken = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) {
      return jsonResponse({ occasions: [] }, 200, requestId);
    }
    const db = getDb();
    const rows = await db
      .select({
        id: occasion.id,
        title: occasion.title,
        areaLabel: occasion.areaLabel,
        targetSize: occasion.targetSize,
        state: occasion.state,
        rev: occasion.rev,
        mode: occasion.mode,
        createdAt: occasion.createdAt,
      })
      .from(occasion)
      .innerJoin(session, eq(session.occasionId, occasion.id))
      .where(
        and(
          eq(session.tokenHash, sha256(rawToken)),
          isNull(session.revokedAt),
          gt(session.expiresAt, new Date()),
        ),
      )
      .orderBy(desc(occasion.createdAt))
      .limit(12);

    return jsonResponse({ occasions: rows }, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const body = await parseJsonBody(request, createOccasionSchema);
    const result = await createOccasion(body);

    const res = jsonResponse(
      {
        occasionId: result.occasionId,
        memberId: result.memberId,
        role: result.role,
        expiresAt: result.expiresAt,
      },
      201,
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
