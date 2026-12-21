import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db";
import { userAccount } from "@/server/db/schema";
import { assertCsrf, assertSameOrigin } from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";
import { getUserCsrfToken, requireUser } from "@/server/http/userAuth";
import { parseJsonBody } from "@/server/http/validation";

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  defaultArea: z.string().trim().min(2).max(80).optional(),
  defaultBudgetPaise: z.number().int().min(1000).max(10_000_000).optional(),
  dietaryPreferences: z.array(z.string().trim().min(1).max(32)).max(10).optional(),
});

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    const user = await requireUser();
    return jsonResponse({ ...user, csrfToken: await getUserCsrfToken() }, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}

export async function PATCH(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    assertCsrf(request, await getUserCsrfToken());
    const user = await requireUser();
    const body = await parseJsonBody(request, updateProfileSchema);
    const db = getDb();

    await db
      .update(userAccount)
      .set({
        ...(body.displayName !== undefined ? { displayName: body.displayName } : {}),
        ...(body.defaultArea !== undefined ? { defaultArea: body.defaultArea } : {}),
        ...(body.defaultBudgetPaise !== undefined
          ? { defaultBudgetPaise: body.defaultBudgetPaise }
          : {}),
        ...(body.dietaryPreferences !== undefined
          ? { dietaryPreferences: body.dietaryPreferences }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(userAccount.id, user.id));

    const updated = await requireUser();
    return jsonResponse(updated, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
