import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { getEnv, resetEnvCache } from "@/server/env";

const BASE_ENV = {
  NODE_ENV: "test",
  APP_MODE: "FIXTURE",
  APP_ORIGIN: "http://localhost:3000",
  DATABASE_URL: "postgresql://localhost:5432/test",
  APP_ENCRYPTION_KEY: "a".repeat(64),
  APP_HMAC_KEY: "b".repeat(64),
  ALLIN_CSRF_KEY: "c".repeat(64),
  APP_KEY_ID: "local-v1",
} as const;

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
    delete process.env.ALLIN_CSRF_KEY;

    expect(() => getEnv()).toThrow(/Invalid server environment configuration/);
  });

  it("throws when encryption key is not 64 hex chars", () => {
    Object.assign(process.env, BASE_ENV, { APP_ENCRYPTION_KEY: "short-key" });

    expect(() => getEnv()).toThrow(/APP_ENCRYPTION_KEY/);
  });

  it("throws when ALLIN_CSRF_KEY is missing or malformed", () => {
    Object.assign(process.env, BASE_ENV);
    delete process.env.ALLIN_CSRF_KEY;

    expect(() => getEnv()).toThrow(/ALLIN_CSRF_KEY/);
  });

  it("rejects reused cryptographic keys across encryption, HMAC, and CSRF", () => {
    const sharedKey = "d".repeat(64);
    Object.assign(process.env, BASE_ENV, {
      APP_ENCRYPTION_KEY: sharedKey,
      APP_HMAC_KEY: sharedKey,
    });

    expect(() => getEnv()).toThrow(/distinct/i);
  });

  it("rejects wildcard or path-containing APP_ORIGIN", () => {
    Object.assign(process.env, BASE_ENV, { APP_ORIGIN: "*" });
    expect(() => getEnv()).toThrow(/APP_ORIGIN/);

    resetEnvCache();
    Object.assign(process.env, BASE_ENV, {
      APP_ORIGIN: "http://localhost:3000/extra",
    });
    expect(() => getEnv()).toThrow(/APP_ORIGIN/);
  });

  it("rejects LIVE or STAGING mode when ALLOW_PROVIDER_READ is not enabled", () => {
    Object.assign(process.env, BASE_ENV, {
      APP_MODE: "LIVE",
      ALLOW_PROVIDER_READ: "false",
    });

    expect(() => getEnv()).toThrow(/APP_MODE|ALLOW_PROVIDER_READ/);
  });

  it("rejects ENABLE_FIXTURE_DEMO_CONTROLS outside development fixture mode", () => {
    Object.assign(process.env, BASE_ENV, {
      NODE_ENV: "production",
      APP_MODE: "FIXTURE",
      ENABLE_FIXTURE_DEMO_CONTROLS: "true",
    });

    expect(() => getEnv()).toThrow(/ENABLE_FIXTURE_DEMO_CONTROLS/);
  });

  it("rejects invalid APP_TZ outside Asia/Kolkata", () => {
    Object.assign(process.env, BASE_ENV, { APP_TZ: "Invalid/Zone" });

    expect(() => getEnv()).toThrow(/APP_TZ/);
  });

  it("parses valid configuration with secure defaults", () => {
    Object.assign(process.env, BASE_ENV);
    delete process.env.APP_KEY_ID;
    delete process.env.APP_ORIGIN;
    delete process.env.ALLOW_PROVIDER_READ;
    delete process.env.ENABLE_FIXTURE_DEMO_CONTROLS;
    delete process.env.APP_TZ;

    const env = getEnv();
    expect(env.APP_MODE).toBe("FIXTURE");
    expect(env.APP_KEY_ID).toBe("local-v1");
    expect(env.APP_ORIGIN).toBe("http://localhost:3000");
    expect(env.ALLOW_PROVIDER_READ).toBe(false);
    expect(env.ENABLE_FIXTURE_DEMO_CONTROLS).toBe(false);
    expect(env.APP_TZ).toBe("Asia/Kolkata");
  });
});
