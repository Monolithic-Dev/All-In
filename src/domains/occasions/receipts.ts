/**
 * @file Idempotent simulated receipt issuance and read-back domain operations.
 * Usage: Re-exported via `src/domains/occasions/service.ts` for `/receipt` API handlers.
 */
import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import { idempotency, occasion, plan, simReceipt } from "@/server/db/schema";
import { AppError } from "@/server/http/response";
import { sha256 } from "@/server/security/crypto";

/**
 * Issues a simulated (non-booking) receipt once unanimous consent reaches READY_SIM.
 * Replays existing receipts idempotently when called with the same actor and Idempotency-Key.
 */
export async function issueSimulatedReceipt(
  occasionId: string,
  actorMemberId: string,
  idempotencyKey: string,
) {
  const db = getDb();
  const keyHash = sha256(idempotencyKey);
  const requestDigest = sha256(`${occasionId}:SIM_RECEIPT`);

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

    if (existingIdem?.resultingReceiptId) {
      const [rec] = await tx
        .select()
        .from(simReceipt)
        .where(eq(simReceipt.id, existingIdem.resultingReceiptId))
        .limit(1);
      if (rec) {
        return {
          receiptId: rec.id,
          reference: rec.reference,
          createdAt: rec.createdAt.toISOString(),
          publicSummary: rec.publicSummaryJson,
          idempotentReplay: true,
        };
      }
    }

    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1);

    if (!occ || !occ.currentPlanId) {
      throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion or plan not found.");
    }
    if (occ.state !== "READY_SIM") {
      throw new AppError(
        409,
        "CONSENT_NOT_UNANIMOUS",
        "Unanimous acceptance is required before issuing a simulated receipt.",
      );
    }

    const [activePlan] = await tx
      .select()
      .from(plan)
      .where(eq(plan.id, occ.currentPlanId))
      .limit(1);

    if (!activePlan) {
      throw new AppError(404, "PLAN_NOT_FOUND", "Active plan not found.");
    }

    const receiptId = randomUUID();
    const reference = `SIM-${receiptId.slice(0, 8).toUpperCase()}`;

    await tx.insert(simReceipt).values({
      id: receiptId,
      occasionId,
      planId: activePlan.id,
      rev: occ.rev,
      reference,
      publicSummaryJson: activePlan.sharedPlanJson,
    });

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
      .set({ state: "SIMULATED", updatedAt: new Date() })
      .where(eq(occasion.id, occasionId));

    return {
      receiptId,
      reference,
      createdAt: new Date().toISOString(),
      publicSummary: activePlan.sharedPlanJson,
      idempotentReplay: false,
    };
  });
}

/**
 * Fetches the active non-superseded simulated receipt for an occasion.
 * Returns explicit simulated=true and reservationMade=false markers.
 */
export async function getSimulatedReceipt(occasionId: string) {
  const db = getDb();
  const [receipt] = await db
    .select()
    .from(simReceipt)
    .where(and(eq(simReceipt.occasionId, occasionId), isNull(simReceipt.supersededAt)))
    .limit(1);
  if (!receipt) throw new AppError(404, "RECEIPT_NOT_FOUND", "No simulated receipt exists yet.");
  return {
    receiptId: receipt.id,
    reference: receipt.reference,
    createdAt: receipt.createdAt.toISOString(),
    publicSummary: receipt.publicSummaryJson,
    simulated: true as const,
    reservationMade: false as const,
  };
}
