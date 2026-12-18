import { describe, it, expect } from "vitest";
import { getDbClientOptions } from "@/server/db";
import type { Env } from "@/server/env";

function makeEnv(overrides: Partial<Env> = {}): Env {
  return {
    NODE_ENV: "development",
    APP_MODE: "FIXTURE",
    APP_ORIGIN: "http://localhost:3000",
    DATABASE_URL: "postgresql://localhost:5432/allin_dev",
    APP_ENCRYPTION_KEY: "a".repeat(64),
    APP_HMAC_KEY: "b".repeat(64),
    ALLIN_CSRF_KEY: "c".repeat(64),
    APP_KEY_ID: "local-v1",
    ALLOW_PROVIDER_READ: false,
    ENABLE_FIXTURE_DEMO_CONTROLS: false,
    APP_TZ: "Asia/Kolkata",
    ...overrides,
  } as Env;
}

describe("Database Client Options", () => {
  it("caps pool size to 5 in development and test", () => {
    const devOpts = getDbClientOptions(makeEnv({ NODE_ENV: "development" }));
    const testOpts = getDbClientOptions(makeEnv({ NODE_ENV: "test" }));

    expect(devOpts.max).toBe(5);
    expect(testOpts.max).toBe(5);
  });

  it("caps pool size to 10 in production demo mode", () => {
    const prodOpts = getDbClientOptions(makeEnv({ NODE_ENV: "production" }));

    expect(prodOpts.max).toBe(10);
  });

  it("sets 2s lock_timeout and 5s statement_timeout on every connection", () => {
    const opts = getDbClientOptions(makeEnv());

    expect(opts.connection).toEqual({
      lock_timeout: 2000,
      statement_timeout: 5000,
    });
  });
});
