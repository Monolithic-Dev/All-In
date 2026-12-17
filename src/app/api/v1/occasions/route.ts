import { z } from "zod";
import { createOccasion } from "@/domains/occasions/service";
import { assertSameOrigin, SESSION_COOKIE_NAME } from "@/server/http/auth";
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

    return res;
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
