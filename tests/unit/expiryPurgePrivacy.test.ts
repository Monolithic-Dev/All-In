import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import * as dbModule from "@/server/db";
import { resetEnvCache } from "@/server/env";
import { AppError } from "@/server/http/response";
import {
  getMeView,
  getOwnProposalView,
  getSharedView,
  getSimulatedReceipt,
} from "@/domains/occasions/service";
import { purgeExpired } from "@/../scripts/purge-expired";

const OCCASION_ID = "11111111-1111-4111-8111-111111111111";
const MEMBER_ID = "22222222-2222-4222-8222-222222222222";

function mockDbWithExpiredOccasion() {
  const expiredOcc = {
    id: OCCASION_ID,
    title: "Expired Dinner",
    areaLabel: "Indiranagar",
    targetSize: 3,
    originalLabel: null,
    originalStart: null,
    plannedStart: new Date(Date.now() - 3 * 3600_000),
    approvedContext: true,
    mode: "FIXTURE" as const,
    state: "COLLECTING" as const,
    rev: 1,
    lockedRoster: false,
    batchId: null,
    currentPlanId: null,
    expiresAt: new Date(Date.now() - 1000),
    createdAt: new Date(Date.now() - 25 * 3600_000),
    updatedAt: new Date(Date.now() - 25 * 3600_000),
  };

  const selectChain = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([expiredOcc]),
  };

  vi.spyOn(dbModule, "getDb").mockReturnValue({
    select: vi.fn(() => selectChain),
  } as never);
}

describe("Synchronous 410 expiry, transactional purge, and privacy controls", () => {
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
    vi.restoreAllMocks();
    process.env = originalEnv;
    resetEnvCache();
  });

  it("returns 410 EXPIRED synchronously on shared, me, proposal/me, and receipt reads", async () => {
    mockDbWithExpiredOccasion();

    for (const fn of [
      () => getSharedView(OCCASION_ID),
      () => getMeView(OCCASION_ID, MEMBER_ID, "csrf"),
      () => getOwnProposalView(OCCASION_ID, MEMBER_ID),
      () => getSimulatedReceipt(OCCASION_ID),
    ]) {
      let caught: unknown;
      try {
        await fn();
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(AppError);
      expect((caught as AppError).status).toBe(410);
      expect((caught as AppError).code).toBe("EXPIRED");
    }
  });

  it("purgeExpired runs inside a transaction clearing circular FK refs before deleting", async () => {
    const updateChain = {
      set: vi.fn().mockReturnThis(),
      where: vi.fn().mockResolvedValue(undefined),
    };
    const deleteChain = {
      where: vi.fn().mockReturnThis(),
      returning: vi.fn().mockResolvedValue([{ id: OCCASION_ID }]),
    };
    const selectChain = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      for: vi.fn().mockResolvedValue([{ id: OCCASION_ID }]),
    };
    const tx = {
      select: vi.fn(() => selectChain),
      update: vi.fn(() => updateChain),
      delete: vi.fn(() => deleteChain),
    };
    const transactionSpy = vi.fn(
      async (cb: (client: typeof tx) => Promise<number>) => cb(tx),
    );

    vi.spyOn(dbModule, "getDb").mockReturnValue({
      transaction: transactionSpy,
      delete: vi.fn(() => deleteChain),
    } as never);

    const purged = await purgeExpired(new Date("2026-12-19T00:00:00.000Z"));
    expect(purged).toBe(1);
    expect(transactionSpy).toHaveBeenCalledTimes(1);
    expect(tx.update).toHaveBeenCalledTimes(1);
    expect(tx.delete).toHaveBeenCalledTimes(1);
  });

  it("exports PrivacyControls client component for /o/[id]/privacy withdraw & close actions", async () => {
    const mod = await import("@/components/PrivacyControls").catch(() => null);
    expect(mod).not.toBeNull();
    expect(typeof mod?.PrivacyControls).toBe("function");
  });
});
