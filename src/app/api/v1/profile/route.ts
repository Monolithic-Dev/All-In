import { eq } from "drizzle-orm";
import { z } from "zod";
import { cookies } from "next/headers";
import { getDb } from "@/server/db";
import { userAccount } from "@/server/db/schema";
import {
  getSupabaseUser,
  refreshSupabaseSession,
  SUPABASE_ACCESS_COOKIE,
  SUPABASE_REFRESH_COOKIE,
} from "@/server/auth/supabase";
import { assertCsrf, assertSameOrigin } from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";
import {
  createUserSession,
  getUserCsrfToken,
  requireUser,
  syncSupabaseUserAccount,
  USER_COOKIE_NAME,
  USER_SESSION_TTL_SECONDS,
} from "@/server/http/userAuth";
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
    const cookieStore = await cookies();
    const accessToken = cookieStore.get(SUPABASE_ACCESS_COOKIE)?.value;
    const refreshToken = cookieStore.get(SUPABASE_REFRESH_COOKIE)?.value;
    const hasLocalSession = Boolean(cookieStore.get(USER_COOKIE_NAME)?.value);
    let user = await requireUser().catch(() => null);
    let refreshedTokens: Awaited<ReturnType<typeof refreshSupabaseSession>> = null;

    if (!user && refreshToken) {
      refreshedTokens = await refreshSupabaseSession(refreshToken);
      if (refreshedTokens) {
        const supabaseUser = await getSupabaseUser(refreshedTokens.access_token);
        if (supabaseUser) user = await syncSupabaseUserAccount(supabaseUser);
      }
    }

    if (!user) user = await requireUser();
    const shouldIssueLocalSession = !hasLocalSession && Boolean(accessToken || refreshedTokens);
    const localSession = shouldIssueLocalSession ? await createUserSession(user.id) : null;
    const response = jsonResponse(
      { ...user, csrfToken: await getUserCsrfToken(localSession?.token ?? refreshedTokens?.access_token) },
      200,
      requestId,
    );
    if (localSession) {
      response.cookies.set(USER_COOKIE_NAME, localSession.token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: USER_SESSION_TTL_SECONDS,
      });
    }
    if (refreshedTokens) {
      response.cookies.set(SUPABASE_ACCESS_COOKIE, refreshedTokens.access_token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: refreshedTokens.expires_in ?? 3600,
      });
      if (refreshedTokens.refresh_token) {
        response.cookies.set(SUPABASE_REFRESH_COOKIE, refreshedTokens.refresh_token, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 60 * 60 * 24 * 30,
        });
      }
    }
    return response;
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
