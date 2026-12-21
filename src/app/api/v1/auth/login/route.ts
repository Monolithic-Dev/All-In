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
import { verifyPassword } from "@/server/security/password";

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const body = await parseJsonBody(request, loginSchema);
    const db = getDb();

    const [user] = await db
      .select()
      .from(userAccount)
      .where(eq(userAccount.email, body.email.toLowerCase()))
      .limit(1);

    if (!user || !verifyPassword(body.password, user.passwordHash)) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
    }

    const res = jsonResponse(
      { id: user.id, email: user.email, displayName: user.displayName },
      200,
      requestId,
    );
    res.cookies.set(USER_COOKIE_NAME, signUserCookie(user.id), {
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
