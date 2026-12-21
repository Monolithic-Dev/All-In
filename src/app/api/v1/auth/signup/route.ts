import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db";
import { userAccount } from "@/server/db/schema";
import { assertSameOrigin } from "@/server/http/auth";
import {
  AppError,
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";
import {
  createUserSession,
  USER_COOKIE_NAME,
  USER_SESSION_TTL_SECONDS,
} from "@/server/http/userAuth";
import { SUPABASE_ACCESS_COOKIE, SUPABASE_REFRESH_COOKIE } from "@/server/auth/supabase";
import { parseJsonBody } from "@/server/http/validation";
import { hashPassword } from "@/server/security/password";
import { enforceRateLimit, requestRateLimitKey } from "@/server/security/rateLimit";

const signupSchema = z.object({
  email: z.string().trim().email().max(160),
  displayName: z.string().trim().min(2).max(80),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    enforceRateLimit(requestRateLimitKey(request, "auth-signup"), 8, 15 * 60_000);
    const body = await parseJsonBody(request, signupSchema);
    const email = body.email.toLowerCase();
    const db = getDb();

    const [existing] = await db
      .select({ id: userAccount.id })
      .from(userAccount)
      .where(eq(userAccount.email, email))
      .limit(1);

    if (existing) {
      throw new AppError(409, "EMAIL_EXISTS", "An account with this email already exists.");
    }

    const id = randomUUID();
    await db.insert(userAccount).values({
      id,
      email,
      displayName: body.displayName,
      passwordHash: hashPassword(body.password),
    });

    const userSession = await createUserSession(id);
    const res = jsonResponse(
      { id, email, displayName: body.displayName },
      201,
      requestId,
    );
    res.cookies.set(USER_COOKIE_NAME, userSession.token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: USER_SESSION_TTL_SECONDS,
    });
    res.cookies.delete(SUPABASE_ACCESS_COOKIE);
    res.cookies.delete(SUPABASE_REFRESH_COOKIE);
    return res;
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
