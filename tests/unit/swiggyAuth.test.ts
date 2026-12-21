import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  decodeSwiggyOAuthSession,
  encodeSwiggyOAuthSession,
} from "@/server/auth/swiggy";
import { resetEnvCache } from "@/server/env";

describe("Swiggy account-bound OAuth state", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      DATABASE_URL: "postgresql://localhost:5432/test",
      APP_ENCRYPTION_KEY: "a".repeat(64),
      APP_HMAC_KEY: "b".repeat(64),
      ALLIN_CSRF_KEY: "c".repeat(64),
      APP_KEY_ID: "test-v1",
    };
    resetEnvCache();
  });

  afterEach(() => {
    process.env = originalEnv;
    resetEnvCache();
  });

  it("round-trips encrypted PKCE state for the owning account", () => {
    const session = {
      userId: "00000000-0000-0000-0000-000000000001",
      verifier: "verifier",
      state: "state",
      redirectUri: "http://localhost:3000/api/v1/mcp/auth/callback",
    };

    expect(decodeSwiggyOAuthSession(encodeSwiggyOAuthSession(session))).toEqual(session);
  });

  it("rejects tampered or cross-account OAuth state", () => {
    const session = {
      userId: "00000000-0000-0000-0000-000000000001",
      verifier: "verifier",
      state: "state",
      redirectUri: "http://localhost:3000/api/v1/mcp/auth/callback",
    };
    const encoded = encodeSwiggyOAuthSession(session);
    const parsed = JSON.parse(encoded) as { userId: string; authTag: string };

    parsed.authTag = `${parsed.authTag.startsWith("a") ? "b" : "a"}${parsed.authTag.slice(1)}`;
    expect(decodeSwiggyOAuthSession(JSON.stringify(parsed))).toBeNull();

    const crossAccount = JSON.parse(encoded) as { userId: string };
    crossAccount.userId = "00000000-0000-0000-0000-000000000002";
    expect(decodeSwiggyOAuthSession(JSON.stringify(crossAccount))).toBeNull();
  });
});
