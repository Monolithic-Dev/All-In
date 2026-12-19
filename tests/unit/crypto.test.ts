import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  computePlanHmac,
  decryptJson,
  encryptJson,
  verifyPlanHmac,
} from "@/server/security/crypto";
import * as sharedOccasion from "@/domains/occasions/shared";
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

  it("binds AES-256-GCM AAD to domainType and inputVersion and rejects tampering (T12)", () => {
    const buildAad = sharedOccasion.buildAad as unknown as (
      occasionId: string,
      memberId: string,
      domainType: "private_input" | "assignment",
      version: number,
    ) => string;

    const aadV1 = buildAad("occ-1", "mem-1", "private_input", 1);
    const aadV2 = buildAad("occ-1", "mem-1", "private_input", 2);
    const aadAssign = buildAad("occ-1", "mem-1", "assignment", 1);

    expect(aadV1).toContain("private_input");
    expect(aadV1).not.toBe(aadV2);
    expect(aadV1).not.toBe(aadAssign);

    const blob = encryptJson({ budgetPaise: 50000 }, aadV1);
    expect(decryptJson<{ budgetPaise: number }>(blob, aadV1).budgetPaise).toBe(
      50000,
    );
    expect(() => decryptJson(blob, aadV2)).toThrow();
    expect(() => decryptJson(blob, aadAssign)).toThrow();

    const tamperedTag = Buffer.from(blob.authTag);
    tamperedTag[0] = (tamperedTag[0] ?? 0) ^ 0xff;
    expect(() =>
      decryptJson({ ...blob, authTag: tamperedTag }, aadV1),
    ).toThrow();
  });

  it("computes and verifies plan HMAC", () => {
    const payload = { planId: "p1", rev: 2 };
    const mac = computePlanHmac(payload);
    expect(verifyPlanHmac(payload, mac)).toBe(true);
    expect(verifyPlanHmac({ planId: "p1", rev: 3 }, mac)).toBe(false);
  });
});
