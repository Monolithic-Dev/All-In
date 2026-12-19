/**
 * @file Synthetic fixture and local MCP evidence batch registration operations.
 * Usage: Re-exported via `src/domains/occasions/service.ts` for evidence ingestion endpoints.
 */
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { fetchFixtureEvidenceBundle } from "@/adapters/mcp/fixtureAdapter";
import { getDb } from "@/server/db";
import { fact, factBatch, occasion } from "@/server/db/schema";
import { AppError } from "@/server/http/response";
import { sha256 } from "@/server/security/crypto";

/**
 * Persists a snapshot batch of synthetic fixture facts and binds it to the occasion.
 * Records batch SHA-256 hash and expiry matching the owning occasion TTL.
 */
export async function registerFixtureEvidence(
  occasionId: string,
  factsInput: Array<{
    category: "MENU" | "CHARGE" | "ROUTE" | "SLOT" | "CAPACITY" | "DIET";
    evidenceRef: string;
    payload: Record<string, unknown>;
  }>,
) {
  const db = getDb();
  const [occ] = await db
    .select()
    .from(occasion)
    .where(eq(occasion.id, occasionId))
    .limit(1);

  if (!occ) {
    throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");
  }

  const batchId = randomUUID();
  const now = new Date();
  const expiresAt = occ.expiresAt;
  const batchHash = sha256(JSON.stringify(factsInput));

  await db.transaction(async (tx) => {
    await tx.insert(factBatch).values({
      id: batchId,
      occasionId,
      revCreated: occ.rev,
      mode: "FIXTURE",
      sourceSet: ["synthetic_fixture_v1"],
      expiresAt,
      batchHash,
    });

    for (const f of factsInput) {
      await tx.insert(fact).values({
        id: randomUUID(),
        batchId,
        category: f.category,
        evidenceRef: f.evidenceRef,
        payloadJson: f.payload,
        provenance: "FIXTURE",
        observedAt: now,
        expiresAt,
        contested: false,
      });
    }

    await tx
      .update(occasion)
      .set({ batchId, updatedAt: now })
      .where(eq(occasion.id, occasionId));
  });

  return { batchId, factCount: factsInput.length };
}

/**
 * Fetches a local MCP fixture bundle for the occasion's area and registers it as evidence.
 * Used in FIXTURE mode to populate menu, fee, slot, and capacity facts in one call.
 */
export async function registerLocalMcpEvidence(occasionId: string) {
  const db = getDb();
  const [occ] = await db
    .select({ areaLabel: occasion.areaLabel })
    .from(occasion)
    .where(eq(occasion.id, occasionId))
    .limit(1);
  if (!occ) throw new AppError(404, "OCCASION_NOT_FOUND", "Occasion not found.");

  const start = new Date(Date.now() + 3600_000).toISOString();
  const end = new Date(Date.now() + 7200_000).toISOString();
  const facts = fetchFixtureEvidenceBundle(occ.areaLabel, start, end);
  return registerFixtureEvidence(occasionId, facts);
}

/**
 * Creates an immutable fixture fact_batch scoped to expectedRev and requested fixtureRefs.
 * Increments occasion rev and returns `{ batchId, rev, expiresAt }` for subsequent solve calls.
 */
export async function createEvidenceBatch(
  occasionId: string,
  expectedRev: number,
  fixtureRefs: string[],
) {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1);

    if (!occ) {
      throw new AppError(404, "NOT_FOUND", "Occasion not found.");
    }
    if (occ.expiresAt <= now) {
      throw new AppError(410, "EXPIRED", "Occasion has expired.");
    }
    if (occ.rev !== expectedRev) {
      throw new AppError(409, "CONFLICT", "Occasion revision mismatch.");
    }

    const start = new Date(Math.max(now.getTime() + 3600_000, occ.plannedStart.getTime())).toISOString();
    const end = new Date(Math.max(now.getTime() + 7200_000, occ.plannedStart.getTime() + 3600_000)).toISOString();
    const allFacts = fetchFixtureEvidenceBundle(occ.areaLabel, start, end);
    const matching = allFacts.filter((item) => fixtureRefs.includes(item.evidenceRef));
    const factsToStore = matching.length > 0 ? matching : allFacts;

    const batchId = randomUUID();
    const nextRev = occ.rev + 1;
    const expiresAt = occ.expiresAt;
    const batchHash = sha256(JSON.stringify({ fixtureRefs, factsToStore }));

    await tx.insert(factBatch).values({
      id: batchId,
      occasionId,
      revCreated: nextRev,
      mode: "FIXTURE",
      sourceSet: fixtureRefs,
      expiresAt,
      batchHash,
    });

    for (const f of factsToStore) {
      await tx.insert(fact).values({
        id: randomUUID(),
        batchId,
        category: f.category,
        evidenceRef: f.evidenceRef,
        payloadJson: f.payload,
        provenance: "FIXTURE",
        observedAt: now,
        expiresAt,
        contested: false,
      });
    }

    await tx
      .update(occasion)
      .set({ batchId, rev: nextRev, updatedAt: now })
      .where(eq(occasion.id, occasionId));

    return {
      batchId,
      rev: nextRev,
      expiresAt: expiresAt.toISOString(),
    };
  });
}
