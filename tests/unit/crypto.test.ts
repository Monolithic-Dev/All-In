import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  computePlanHmac,
  computeCsrfToken,
  decryptJson,
  encryptJson,
  verifyPlanHmac,
} from "@/server/security/crypto";
import { resetEnvCache } from "@/server/env";

describe("Security Crypto", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    resetEnvCache();
    process.env = {
      ...originalEnv,
      DATABASE_URL: "postgresql://localhost:5432/test",
      APP_ENCRYPTION_KEY: "a".repeat(64),
      APP_HMAC_KEY: "b".repeat(64),
      ALLIN_CSRF_KEY: "c".repeat(64),
      APP_KEY_ID: "test-v1",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    resetEnvCache();
  });

  it("encrypts and decrypts JSON with matching AAD and rejects wrong AAD", () => {
    const aad = "occ-1:mem-1";
    const blob = encryptJson({ budgetMaxPaise: 50000 }, aad);
    const dec = decryptJson<{ budgetMaxPaise: number }>(blob, aad);
    expect(dec.budgetMaxPaise).toBe(50000);
    expect(() => decryptJson(blob, "occ-1:mem-2")).toThrow();
  });

  it("computes and verifies plan HMAC", () => {
    const payload = { planId: "p1", rev: 2 };
    const mac = computePlanHmac(payload);
    expect(verifyPlanHmac(payload, mac)).toBe(true);
    expect(verifyPlanHmac({ planId: "p1", rev: 3 }, mac)).toBe(false);
  });

  it("derives stable CSRF tokens from the session token and server key", () => {
    const first = computeCsrfToken("session-token");
    expect(first).toHaveLength(64);
    expect(computeCsrfToken("session-token")).toBe(first);
    expect(computeCsrfToken("other-session")).not.toBe(first);
  });
});
