import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { userAccount } from "../db/schema";
import { getEnv } from "../env";
import { AppError } from "./response";
import { getSupabaseUser, SUPABASE_ACCESS_COOKIE } from "../auth/supabase";

export const USER_COOKIE_NAME = "allin_user";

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

export async function requireUser() {
  const cookieStore = await cookies();
  const supabaseToken = cookieStore.get(SUPABASE_ACCESS_COOKIE)?.value;
  if (supabaseToken) {
    const supabaseUser = await getSupabaseUser(supabaseToken);
    if (supabaseUser) {
      const displayName =
        supabaseUser.user_metadata?.full_name ??
        supabaseUser.user_metadata?.name ??
        supabaseUser.email?.split("@")[0] ??
        "AllIn member";
      return {
        id: supabaseUser.id,
        email: supabaseUser.email ?? "",
        displayName,
        defaultArea: "Indiranagar, Bengaluru",
        defaultBudgetPaise: 60000,
        dietaryPreferences: [],
        createdAt: new Date(),
      };
    }
  }
  const raw = cookieStore.get(USER_COOKIE_NAME)?.value;
  if (!raw) {
    throw new AppError(401, "UNAUTHORIZED", "Please sign in to continue.");
  }
  const userId = verifyUserCookie(raw);
  if (!userId) {
    throw new AppError(401, "UNAUTHORIZED", "Invalid user session.");
  }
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
    .where(eq(userAccount.id, userId))
    .limit(1);

  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Account not found.");
  }
  return user;
}
