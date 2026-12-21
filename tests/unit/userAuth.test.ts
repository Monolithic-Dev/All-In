import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/server/db";
import { cookies } from "next/headers";
import {
  createUserSession,
  getUserCsrfToken,
  revokeUserSession,
  USER_COOKIE_NAME,
  USER_SESSION_TTL_SECONDS,
} from "@/server/http/userAuth";
import { resetEnvCache } from "@/server/env";
import { refreshSupabaseSession } from "@/server/auth/supabase";

vi.mock("@/server/db", () => ({
  getDb: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

const mockedGetDb = vi.mocked(getDb);
const mockedCookies = vi.mocked(cookies);

describe("revocable account sessions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetEnvCache();
    process.env.DATABASE_URL = "postgresql://localhost:5432/allin_test";
    process.env.APP_ENCRYPTION_KEY = "a".repeat(64);
    process.env.APP_HMAC_KEY = "b".repeat(64);
    process.env.ALLIN_CSRF_KEY = "c".repeat(64);
    process.env.APP_KEY_ID = "test-v1";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "publishable-test-key";
  });

  it("stores only a digest and returns a bounded bearer token", async () => {
    const values = vi.fn().mockResolvedValue([]);
    mockedGetDb.mockReturnValue({ insert: vi.fn(() => ({ values })) } as never);

    const before = Date.now();
    const result = await createUserSession("00000000-0000-0000-0000-000000000001");
    const [row] = values.mock.calls[0] ?? [];

    expect(result.token).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    expect(row.tokenHash).toBeInstanceOf(Buffer);
    expect(row.tokenHash).toHaveLength(32);
    expect(row.tokenHash.toString("utf8")).not.toContain(result.token);
    expect(row.expiresAt.getTime()).toBeGreaterThanOrEqual(
      before + USER_SESSION_TTL_SECONDS * 1000 - 100,
    );
  });

  it("revokes only the matching active session", async () => {
    const where = vi.fn().mockResolvedValue([]);
    const set = vi.fn(() => ({ where }));
    mockedGetDb.mockReturnValue({ update: vi.fn(() => ({ set })) } as never);

    await revokeUserSession("session-token");

    expect(set).toHaveBeenCalledWith(expect.objectContaining({ revokedAt: expect.any(Date) }));
    expect(where).toHaveBeenCalledOnce();
  });

  it("derives the profile CSRF token from the HttpOnly account cookie", async () => {
    mockedCookies.mockResolvedValue({
      get: (name: string) => (name === USER_COOKIE_NAME ? { value: "session-token" } : undefined),
    } as never);

    const token = await getUserCsrfToken();

    expect(token).toMatch(/^[A-Za-z0-9_-]{40,}$/);
  });

  it("accepts a rotated Supabase refresh response and rejects an incomplete one", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        new Response(JSON.stringify({ access_token: "new-access", refresh_token: "new-refresh", expires_in: 3600 }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ).mockResolvedValueOnce(
        new Response(JSON.stringify({ refresh_token: "missing-access" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    await expect(refreshSupabaseSession("old-refresh")).resolves.toMatchObject({
      access_token: "new-access",
      refresh_token: "new-refresh",
    });
    await expect(refreshSupabaseSession("old-refresh")).resolves.toBeNull();
    vi.unstubAllGlobals();
  });
});
