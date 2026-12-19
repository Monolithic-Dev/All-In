import { createHash, randomUUID } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { and, eq } from "drizzle-orm";
import { getDb, closeDb } from "@/server/db";
import { fact, factBatch, occasion, simReceipt } from "@/server/db/schema";

export function assertFixturePriceChangeAllowed(mode: string): void {
  if (mode !== "FIXTURE") {
    throw new Error("Refusing fixture price change outside APP_MODE=FIXTURE.");
  }
}

export function changeMenuPrice(payload: Record<string, unknown>, venueId: string, mealPaise: number) {
  if (payload.venueId !== venueId) return payload;
  return { ...payload, mealPaise };
}

/** Creates an immutable replacement evidence batch and invalidates the current plan. */
export async function changeFixturePrice(
  occasionId: string,
  venueId = "a",
  mealPaise = 25_900,
): Promise<{ batchId: string; rev: number }> {
  if (!Number.isInteger(mealPaise) || mealPaise < 0) throw new Error("mealPaise must be a non-negative integer.");
  const db = getDb();
  return db.transaction(async (tx) => {
    const [occ] = await tx.select().from(occasion).where(eq(occasion.id, occasionId)).limit(1);
    if (!occ) throw new Error("Occasion not found.");
    if (occ.mode !== "FIXTURE") throw new Error("Price changes are only permitted for FIXTURE occasions.");
    if (!occ.batchId) throw new Error("Occasion has no evidence batch.");
    const [sourceBatch] = await tx.select().from(factBatch).where(eq(factBatch.id, occ.batchId)).limit(1);
    if (!sourceBatch) throw new Error("Evidence batch not found.");
    const sourceFacts = await tx.select().from(fact).where(eq(fact.batchId, sourceBatch.id));
    const batchId = randomUUID();
    const now = new Date();
    const clonedFacts = sourceFacts.map((item) => ({
      ...item,
      id: randomUUID(),
      batchId,
      payloadJson: item.category === "MENU"
        ? changeMenuPrice(item.payloadJson as Record<string, unknown>, venueId, mealPaise)
        : item.payloadJson,
    }));
    const batchHash = createHash("sha256").update(JSON.stringify(clonedFacts.map((item) => item.payloadJson))).digest();
    await tx.insert(factBatch).values({
      id: batchId,
      occasionId,
      revCreated: occ.rev + 1,
      mode: "FIXTURE",
      sourceSet: ["scripts/change-fixture-price.ts"],
      createdAt: now,
      expiresAt: sourceBatch.expiresAt,
      batchHash,
    });
    await tx.insert(fact).values(clonedFacts);
    const nextRev = occ.rev + 1;
    await tx.update(simReceipt).set({ supersededAt: now }).where(and(eq(simReceipt.occasionId, occasionId), eq(simReceipt.rev, occ.rev)));
    await tx.update(occasion).set({ batchId, currentPlanId: null, lockedRoster: false, state: "STALE", rev: nextRev, updatedAt: now }).where(and(eq(occasion.id, occasionId), eq(occasion.rev, occ.rev)));
    return { batchId, rev: nextRev };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [occasionId, venueId = "a", price = "25900"] = process.argv.slice(2);
  if (!occasionId) throw new Error("Usage: npm run db:change-fixture-price -- <occasionId> [venueId] [mealPaise]");
  try {
    const result = await changeFixturePrice(occasionId, venueId, Number(price));
    console.log(`Created replacement FIXTURE batch ${result.batchId} at revision ${result.rev}.`);
  } finally {
    await closeDb();
  }
}
