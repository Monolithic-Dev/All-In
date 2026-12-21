import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "../db";
import { userAccount, userSession } from "../db/schema";
import { getEnv } from "../env";
import { AppError } from "./response";
import { deriveCsrfToken } from "../security/crypto";
import {
  getSupabaseUser,
  SUPABASE_ACCESS_COOKIE,
  type SupabaseUser,
} from "../auth/supabase";
import { generateToken, sha256 } from "../security/crypto";

export const USER_COOKIE_NAME = "allin_user";
export const USER_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const SUPABASE_MANAGED_PASSWORD_HASH = "supabase-managed";

/**
 * Mirrors a Supabase Auth identity into the local profile table.
 *
 * Occasion membership remains intentionally separate from account login, but
 * profile defaults need a durable local row for Google users. The sentinel
 * password can never pass `verifyPassword`, so a Supabase-managed account
 * cannot accidentally be used as a password account.
 */
export async function syncSupabaseUserAccount(supabaseUser: SupabaseUser) {
  if (!supabaseUser.id || !supabaseUser.email) {
    throw new AppError(401, "UNAUTHORIZED", "Supabase did not return a usable account.");
  }

  const email = supabaseUser.email.toLowerCase();
  const displayName =
    supabaseUser.user_metadata?.full_name ??
    supabaseUser.user_metadata?.name ??
    email.split("@")[0] ??
    "AllIn member";
  const db = getDb();
  const existingById = await db
    .select({ id: userAccount.id })
    .from(userAccount)
    .where(eq(userAccount.id, supabaseUser.id))
    .limit(1);

  if (existingById.length > 0) {
    await db
      .update(userAccount)
      .set({ email, displayName, updatedAt: new Date() })
      .where(eq(userAccount.id, supabaseUser.id));
  } else {
    const existingByEmail = await db
      .select({ id: userAccount.id })
      .from(userAccount)
      .where(eq(userAccount.email, email))
      .limit(1);

    const existingEmailId = existingByEmail[0]?.id;
    if (existingEmailId) {
      await db
        .update(userAccount)
        .set({ id: supabaseUser.id, displayName, updatedAt: new Date() })
        .where(eq(userAccount.id, existingEmailId));
    } else {
      await db.insert(userAccount).values({
        id: supabaseUser.id,
        email,
        displayName,
        passwordHash: SUPABASE_MANAGED_PASSWORD_HASH,
      });
    }
  }

  const [account] = await db
    .select({
      id: userAccount.id,
      email: userAccount.email,
      displayName: userAccount.displayName,
      defaultArea: userAccount.defaultArea,
      defaultBudgetPaise: userAccount.defaultBudgetPaise,
      dietaryPreferences: userAccount.dietaryPreferences,
      createdAt: userAccount.createdAt,
    })
    .from(userAccount)
    .where(eq(userAccount.id, supabaseUser.id))
    .limit(1);

  if (!account) {
    throw new AppError(500, "AUTH_SYNC_FAILED", "Could not synchronize the account profile.");
  }
  return account;
}

export function signUserCookie(userId: string): string {
  const env = getEnv();
  const sig = createHmac("sha256", Buffer.from(env.APP_HMAC_KEY, "hex"))
    .update(userId)
    .digest("hex");
  return `${userId}.${sig}`;
}

export function verifyUserCookie(value: string): string | null {
  const [userId, sig] = value.split(".");
  if (!userId || !sig) return null;
  const env = getEnv();
  const expected = createHmac("sha256", Buffer.from(env.APP_HMAC_KEY, "hex"))
    .update(userId)
    .digest("hex");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return userId;
}

/**
 * Creates a revocable account session. The raw token is returned only to the
 * route that sets the HttpOnly cookie; the database stores its digest.
 */
export async function createUserSession(userId: string) {
  const { raw, hash } = generateToken();
  const expiresAt = new Date(Date.now() + USER_SESSION_TTL_SECONDS * 1000);
  await getDb().insert(userSession).values({
    id: randomUUID(),
    userId,
    tokenHash: hash,
    expiresAt,
  });
  return { token: raw, expiresAt };
}

/** Revokes the database session bound to an account cookie, if present. */
export async function revokeUserSession(rawToken: string | undefined) {
  if (!rawToken) return;
  await getDb()
    .update(userSession)
    .set({ revokedAt: new Date() })
    .where(
      and(eq(userSession.tokenHash, sha256(rawToken)), isNull(userSession.revokedAt)),
    );
}

export async function requireUser() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(USER_COOKIE_NAME)?.value;
  if (raw) {
    const db = getDb();
    const [user] = await db
      .select({
        id: userAccount.id,
        email: userAccount.email,
        displayName: userAccount.displayName,
        defaultArea: userAccount.defaultArea,
        defaultBudgetPaise: userAccount.defaultBudgetPaise,
        dietaryPreferences: userAccount.dietaryPreferences,
        createdAt: userAccount.createdAt,
      })
      .from(userAccount)
      .innerJoin(userSession, eq(userSession.userId, userAccount.id))
      .where(
        and(
          eq(userSession.tokenHash, sha256(raw)),
          isNull(userSession.revokedAt),
          gt(userSession.expiresAt, new Date()),
        ),
      )
      .limit(1);
    if (user) return user;
    throw new AppError(401, "UNAUTHORIZED", "Invalid or expired user session.");
  }

  const supabaseToken = cookieStore.get(SUPABASE_ACCESS_COOKIE)?.value;
  if (supabaseToken) {
    const supabaseUser = await getSupabaseUser(supabaseToken);
    if (supabaseUser) return syncSupabaseUserAccount(supabaseUser);
  }

  throw new AppError(401, "UNAUTHORIZED", "Please sign in to continue.");
}

/**
 * Returns a client-readable, user-session-bound CSRF token without exposing
 * the httpOnly account or Supabase access cookie. The profile page obtains it
 * from its authenticated GET and echoes it on PATCH.
 */
export async function getUserCsrfToken(rawOverride?: string): Promise<string> {
  const cookieStore = await cookies();
  const raw = rawOverride ??
    cookieStore.get(USER_COOKIE_NAME)?.value ??
    cookieStore.get(SUPABASE_ACCESS_COOKIE)?.value;
  if (!raw) throw new AppError(401, "UNAUTHORIZED", "Please sign in to continue.");
  return deriveCsrfToken(raw);
}
