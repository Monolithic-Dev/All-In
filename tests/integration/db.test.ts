import { randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { describe, it, expect, afterAll } from "vitest";
import { checkDbHealth, closeDb, getDb, getDbClient } from "@/server/db";
import {
  factBatch,
  member,
  occasion,
  plan,
  simReceipt,
} from "@/server/db/schema";

describe("Database Connectivity, Timeouts & Schema Constraints", () => {
  afterAll(async () => {
    await closeDb();
  });

  it("connects to PostgreSQL and executes SELECT 1", async () => {
    const ok = await checkDbHealth();
    expect(ok).toBe(true);
  });

  it("enforces 2s lock_timeout and 5s statement_timeout on DB sessions", async () => {
    const client = getDbClient();
    const lockRows = await client<{ lock_timeout: string }[]>`SHOW lock_timeout`;
    const stmtRows = await client<{ statement_timeout: string }[]>`SHOW statement_timeout`;

    expect(lockRows[0]?.lock_timeout).toBe("2s");
    expect(stmtRows[0]?.statement_timeout).toBe("5s");
  });

  it("rejects occasion target_size outside 2..12 and expires_at beyond 24h", async () => {
    const db = getDb();
    const now = new Date();
    const invalidSizeId = randomUUID();

    await expect(
      db.insert(occasion).values({
        id: invalidSizeId,
        title: "Too Small",
        areaLabel: "Coimbatore",
        targetSize: 1,
        plannedStart: new Date(now.getTime() + 3600_000),
        approvedContext: true,
        mode: "FIXTURE",
        state: "COLLECTING",
        expiresAt: new Date(now.getTime() + 7200_000),
      }),
    ).rejects.toThrow();

    await expect(
      db.insert(occasion).values({
        id: randomUUID(),
        title: "Too Long Expiry",
        areaLabel: "Coimbatore",
        targetSize: 4,
        plannedStart: new Date(now.getTime() + 3600_000),
        approvedContext: true,
        mode: "FIXTURE",
        state: "COLLECTING",
        createdAt: now,
        expiresAt: new Date(now.getTime() + 25 * 3600_000),
      }),
    ).rejects.toThrow();
  });

  it("enforces member_one_active_host partial unique index", async () => {
    const db = getDb();
    const occId = randomUUID();
    const now = new Date();

    try {
      await db.insert(occasion).values({
        id: occId,
        title: "Host Index Test",
        areaLabel: "Coimbatore",
        targetSize: 4,
        plannedStart: new Date(now.getTime() + 3600_000),
        approvedContext: true,
        mode: "FIXTURE",
        state: "COLLECTING",
        expiresAt: new Date(now.getTime() + 7200_000),
      });

      const host1Id = randomUUID();
      await db.insert(member).values({
        id: host1Id,
        occasionId: occId,
        role: "HOST",
        status: "ACTIVE",
      });

      await expect(
        db.insert(member).values({
          id: randomUUID(),
          occasionId: occId,
          role: "HOST",
          status: "ACTIVE",
        }),
      ).rejects.toThrow();

      await db
        .update(member)
        .set({ status: "WITHDRAWN" })
        .where(eq(member.id, host1Id));

      await expect(
        db.insert(member).values({
          id: randomUUID(),
          occasionId: occId,
          role: "HOST",
          status: "ACTIVE",
        }),
      ).resolves.toBeDefined();
    } finally {
      await db.delete(occasion).where(eq(occasion.id, occId));
    }
  });

  it("enforces plan_one_active partial unique index and SIM- receipt prefix", async () => {
    const db = getDb();
    const occId = randomUUID();
    const batchId = randomUUID();
    const now = new Date();

    try {
      await db.insert(occasion).values({
        id: occId,
        title: "Plan Index Test",
        areaLabel: "Coimbatore",
        targetSize: 4,
        plannedStart: new Date(now.getTime() + 3600_000),
        approvedContext: true,
        mode: "FIXTURE",
        state: "READY_TO_PLAN",
        expiresAt: new Date(now.getTime() + 7200_000),
      });

      await db.insert(factBatch).values({
        id: batchId,
        occasionId: occId,
        revCreated: 1,
        mode: "FIXTURE",
        sourceSet: ["fixture"],
        expiresAt: new Date(now.getTime() + 7200_000),
        batchHash: randomBytes(32),
      });

      const plan1Id = randomUUID();
      await db.insert(plan).values({
        id: plan1Id,
        occasionId: occId,
        rev: 2,
        batchId,
        sharedPlanJson: { venueLabel: "Bistro A" },
        internalHmac: randomBytes(32),
        validUntil: new Date(now.getTime() + 3600_000),
        state: "ACTIVE",
      });

      await expect(
        db.insert(plan).values({
          id: randomUUID(),
          occasionId: occId,
          rev: 3,
          batchId,
          sharedPlanJson: { venueLabel: "Bistro B" },
          internalHmac: randomBytes(32),
          validUntil: new Date(now.getTime() + 3600_000),
          state: "ACTIVE",
        }),
      ).rejects.toThrow();

      await expect(
        db.insert(simReceipt).values({
          id: randomUUID(),
          occasionId: occId,
          planId: plan1Id,
          rev: 2,
          reference: "BOOKED-123",
          publicSummaryJson: { venueLabel: "Bistro A" },
        }),
      ).rejects.toThrow();
    } finally {
      await db.delete(occasion).where(eq(occasion.id, occId));
    }
  });

  it("enforces deferrable cross-occasion FK for occasion.batch_id", async () => {
    const db = getDb();
    const occ1Id = randomUUID();
    const occ2Id = randomUUID();
    const foreignBatchId = randomUUID();
    const now = new Date();

    try {
      await db.insert(occasion).values([
        {
          id: occ1Id,
          title: "Occasion One",
          areaLabel: "Coimbatore",
          targetSize: 4,
          plannedStart: new Date(now.getTime() + 3600_000),
          approvedContext: true,
          mode: "FIXTURE",
          state: "COLLECTING",
          expiresAt: new Date(now.getTime() + 7200_000),
        },
        {
          id: occ2Id,
          title: "Occasion Two",
          areaLabel: "Coimbatore",
          targetSize: 4,
          plannedStart: new Date(now.getTime() + 3600_000),
          approvedContext: true,
          mode: "FIXTURE",
          state: "COLLECTING",
          expiresAt: new Date(now.getTime() + 7200_000),
        },
      ]);

      await db.insert(factBatch).values({
        id: foreignBatchId,
        occasionId: occ2Id,
        revCreated: 1,
        mode: "FIXTURE",
        sourceSet: ["fixture"],
        expiresAt: new Date(now.getTime() + 7200_000),
        batchHash: randomBytes(32),
      });

      await expect(
        db.transaction(async (tx) => {
          await tx
            .update(occasion)
            .set({ batchId: foreignBatchId })
            .where(eq(occasion.id, occ1Id));
        }),
      ).rejects.toThrow(/occasion_batch_scope/);
    } finally {
      await db.delete(occasion).where(eq(occasion.id, occ1Id));
      await db.delete(occasion).where(eq(occasion.id, occ2Id));
    }
  });
});
