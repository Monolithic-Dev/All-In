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
import { signUserCookie, USER_COOKIE_NAME } from "@/server/http/userAuth";
import { SUPABASE_ACCESS_COOKIE, SUPABASE_REFRESH_COOKIE } from "@/server/auth/supabase";
import { parseJsonBody } from "@/server/http/validation";
import { hashPassword } from "@/server/security/password";

const signupSchema = z.object({
  email: z.string().trim().email().max(160),
  displayName: z.string().trim().min(2).max(80),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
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

    const res = jsonResponse(
      { id, email, displayName: body.displayName },
      201,
      requestId,
    );
    res.cookies.set(USER_COOKIE_NAME, signUserCookie(id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
    });
    res.cookies.delete(SUPABASE_ACCESS_COOKIE);
    res.cookies.delete(SUPABASE_REFRESH_COOKIE);
    return res;
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
