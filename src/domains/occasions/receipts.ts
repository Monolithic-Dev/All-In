/**
 * @file Idempotent simulated receipt issuance and read-back domain operations.
 * Usage: Re-exported via `src/domains/occasions/service.ts` for `/sim-receipt` and `/receipt`.
 */
import { randomUUID } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import type { SharedPlanSummary } from "@/domains/planning/solver";
import { getDb } from "@/server/db";
import { idempotency, occasion, plan, simReceipt } from "@/server/db/schema";
import { AppError } from "@/server/http/response";
import { sha256 } from "@/server/security/crypto";
import { assertOccasionActive } from "./lifecycle";

/**
 * Formats a stored simulated receipt row and its shared plan summary into OpenAPI Receipt DTO.
 * Always marks mode as FIXTURE and simulated as true so no real reservation is implied.
 */
function toReceiptDto(
  rec: typeof simReceipt.$inferSelect,
  idempotentReplay: boolean,
) {
  const summary = (rec.publicSummaryJson ?? {}) as Partial<SharedPlanSummary>;
  return {
    receiptId: rec.id,
    reference: rec.reference,
    mode: "FIXTURE" as const,
    simulated: true as const,
    superseded: rec.supersededAt !== null,
    venueLabel: summary.venueName ?? "Fixture Venue",
    startAt: summary.slotStartIso ?? rec.createdAt.toISOString(),
    createdAt: rec.createdAt.toISOString(),
    publicSummary: rec.publicSummaryJson,
    idempotentReplay,
    reservationMade: false as const,
  };
}

/**
 * Issues a simulated (non-booking) receipt once unanimous consent reaches READY_SIM.
 * Replays existing receipts idempotently when called with the same actor and Idempotency-Key.
 */
export async function issueSimulatedReceipt(
  occasionId: string,
  actorMemberId: string,
  idempotencyKey: string,
  expectedRev?: number,
  expectedPlanId?: string,
) {
  const db = getDb();
  const keyHash = sha256(idempotencyKey);
  const requestDigest = sha256(
    `${occasionId}:SIM_RECEIPT:${expectedRev ?? "any"}:${expectedPlanId ?? "any"}`,
  );

  return db.transaction(async (tx) => {
    const [existingIdem] = await tx
      .select()
      .from(idempotency)
      .where(
        and(
          eq(idempotency.actorMemberId, actorMemberId),
          eq(idempotency.action, "SIM_RECEIPT"),
          eq(idempotency.keyHash, keyHash),
        ),
      )
      .limit(1);

    if (existingIdem) {
      if (!existingIdem.requestDigest.equals(requestDigest)) {
        throw new AppError(
          409,
          "CONFLICT",
          "Idempotency-Key was already used with a different request payload.",
        );
      }
      if (existingIdem.resultingReceiptId) {
        const [rec] = await tx
          .select()
          .from(simReceipt)
          .where(eq(simReceipt.id, existingIdem.resultingReceiptId))
          .limit(1);
        if (rec) {
          return toReceiptDto(rec, true);
        }
      }
    }

    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1);

    if (!occ || !occ.currentPlanId) {
      throw new AppError(404, "NOT_FOUND", "Occasion or plan not found.");
    }
    if (expectedRev !== undefined && occ.rev !== expectedRev) {
      throw new AppError(409, "CONFLICT", "Occasion revision mismatch.");
    }
    if (expectedPlanId !== undefined && occ.currentPlanId !== expectedPlanId) {
      throw new AppError(404, "NOT_FOUND", "Plan not found for occasion.");
    }
    if (occ.state !== "READY_SIM") {
      throw new AppError(
        409,
        "CONFLICT",
        "Unanimous acceptance is required before issuing a simulated receipt.",
      );
    }

    const [activePlan] = await tx
      .select()
      .from(plan)
      .where(eq(plan.id, occ.currentPlanId))
      .limit(1);

    if (!activePlan) {
      throw new AppError(404, "NOT_FOUND", "Active plan not found.");
    }

    const receiptId = randomUUID();
    const reference = `SIM-${receiptId.slice(0, 8).toUpperCase()}`;
    const now = new Date();

    const [inserted] = await tx
      .insert(simReceipt)
      .values({
        id: receiptId,
        occasionId,
        planId: activePlan.id,
        rev: occ.rev,
        reference,
        publicSummaryJson: activePlan.sharedPlanJson,
        createdAt: now,
      })
      .returning();

    await tx.insert(idempotency).values({
      occasionId,
      actorMemberId,
      keyHash,
      action: "SIM_RECEIPT",
      requestDigest,
      resultingReceiptId: receiptId,
      expiresAt: occ.expiresAt,
    });

    await tx
      .update(occasion)
      .set({ state: "SIMULATED", updatedAt: now })
      .where(eq(occasion.id, occasionId));

    if (!inserted) {
      throw new AppError(500, "INTERNAL_ERROR", "Failed to create simulated receipt.");
    }

    return toReceiptDto(inserted, false);
  });
}

/**
 * Fetches the active non-superseded simulated receipt for an occasion or null if none exists.
 * Returns OpenAPI Receipt fields with explicit simulated=true and reservationMade=false markers.
 */
export async function getSimulatedReceipt(occasionId: string) {
  const db = getDb();
  const [occ] = await db
    .select()
    .from(occasion)
    .where(eq(occasion.id, occasionId))
    .limit(1);

  if (!occ) {
    throw new AppError(404, "NOT_FOUND", "Occasion not found.");
  }
  assertOccasionActive(occ.expiresAt);

  const active = await db
    .select()
    .from(simReceipt)
    .where(and(eq(simReceipt.occasionId, occasionId), isNull(simReceipt.supersededAt)))
    .orderBy(desc(simReceipt.createdAt))
    .limit(1);
  const [receipt] = active.length > 0 ? active : await db
    .select()
    .from(simReceipt)
    .where(eq(simReceipt.occasionId, occasionId))
    .orderBy(desc(simReceipt.createdAt))
    .limit(1);
  if (!receipt) {
    return null;
  }
  return toReceiptDto(receipt, false);
}
