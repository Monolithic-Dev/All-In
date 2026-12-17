import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getEnv, resetEnvCache } from "@/server/env";

describe("Server Environment Validation", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    resetEnvCache();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    resetEnvCache();
  });

  it("throws when required secrets are missing", () => {
    delete process.env.DATABASE_URL;
    delete process.env.APP_ENCRYPTION_KEY;
    delete process.env.APP_HMAC_KEY;

    expect(() => getEnv()).toThrow(/Invalid server environment configuration/);
  });

  it("throws when encryption key is not 64 hex chars", () => {
    process.env.DATABASE_URL = "postgresql://localhost:5432/test";
    process.env.APP_ENCRYPTION_KEY = "short-key";
    process.env.APP_HMAC_KEY = "a".repeat(64);

    expect(() => getEnv()).toThrow(/APP_ENCRYPTION_KEY/);
  });

  it("parses valid configuration", () => {
    delete process.env.APP_KEY_ID;
    process.env.DATABASE_URL = "postgresql://localhost:5432/test";
    process.env.APP_ENCRYPTION_KEY = "a".repeat(64);
    process.env.APP_HMAC_KEY = "b".repeat(64);

    const env = getEnv();
    expect(env.APP_MODE).toBe("FIXTURE");
    expect(env.APP_KEY_ID).toBe("local-v1");
  });
});
