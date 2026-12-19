/**
 * @file Occasion lifecycle domain module for creation, zero-leak Shared DTO reads, and purging.
 * Usage: Re-exported via `src/domains/occasions/service.ts` for `/api/v1/occasions` handlers.
 */
import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import { member, occasion, plan, privateInput, session, simReceipt } from "@/server/db/schema";
import { AppError } from "@/server/http/response";
import { deriveCsrfToken, generateToken } from "@/server/security/crypto";
import { parseOffsetInstant } from "@/shared/time";

export interface CreateOccasionInput {
  title: string;
  areaLabel: string;
  targetSize: number;
  startAt: string;
  originalLabel?: string | null;
  originalStart?: string | null;
  approvedContext: boolean;
  adultConsent: boolean;
  mode?: "FIXTURE";
}

export interface SharedViewDto {
  occasionId: string;
  rev: number;
  state: typeof occasion.$inferSelect.state;
  mode: typeof occasion.$inferSelect.mode;
  rosterSize: number;
  expiresAt: string;
  title: string;
  areaLabel: string;
  targetSize: number;
  startAt: string;
  originalLabel: string | null;
  originalStart: string | null;
}

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

/**
 * Parses an offset ISO string and rethrows validation failures as HTTP 400 INVALID_INPUT.
 * Ensures client-supplied schedule timestamps carry explicit timezone offsets before DB writes.
 */
function parseRequiredOffsetIso(value: string, fieldName: string): Date {
  try {
    return parseOffsetInstant(value);
  } catch {
    throw new AppError(
      400,
      "INVALID_INPUT",
      `${fieldName} must be an ISO-8601 timestamp with explicit timezone offset.`,
    );
  }
}

/**
 * Computes occasion TTL expiry as min(created + 24h, start + 2h) and rejects elapsed windows.
 * Enforces D03 ephemerality while guaranteeing Postgres expires_at > created_at invariants hold.
 */
export function computeOccasionExpiresAt(now: Date, startAt: Date): Date {
  const cappedMs = Math.min(
    now.getTime() + TWENTY_FOUR_HOURS_MS,
    startAt.getTime() + TWO_HOURS_MS,
  );
  if (cappedMs <= now.getTime()) {
    throw new AppError(
      400,
      "INVALID_INPUT",
      "Occasion start time window has already elapsed.",
    );
  }
  return new Date(cappedMs);
}

/**
 * Projects a stored occasion row and active member count into the strict OpenAPI Shared DTO.
 * Strips all private counts, budgets, approval tallies, and participant identifiers before return.
 */
export function toSharedDto(
  occ: typeof occasion.$inferSelect,
  rosterSize: number,
): SharedViewDto {
  return {
    occasionId: occ.id,
    rev: occ.rev,
    state: occ.state,
    mode: occ.mode,
    rosterSize,
    expiresAt: occ.expiresAt.toISOString(),
    title: occ.title,
    areaLabel: occ.areaLabel,
    targetSize: occ.targetSize,
    startAt: occ.plannedStart.toISOString(),
    originalLabel: occ.originalLabel,
    originalStart: occ.originalStart ? occ.originalStart.toISOString() : null,
  };
}

/**
 * Creates a new FIXTURE occasion, active HOST member, and host session inside one transaction.
 * Enforces adult/context consent, offset timestamps, and min(24h, start + 2h) ephemeral expiry.
 */
export async function createOccasion(input: CreateOccasionInput) {
  if (!input.approvedContext || !input.adultConsent) {
    throw new AppError(
      400,
      "INVALID_INPUT",
      "Approved adult voluntary context is required.",
    );
  }
  if (input.mode && input.mode !== "FIXTURE") {
    throw new AppError(
      400,
      "INVALID_INPUT",
      "Only FIXTURE mode is enabled.",
    );
  }

  const plannedStart = parseRequiredOffsetIso(input.startAt, "startAt");
  const originalStart =
    input.originalStart !== undefined && input.originalStart !== null
      ? parseRequiredOffsetIso(input.originalStart, "originalStart")
      : null;

  const db = getDb();
  const occasionId = randomUUID();
  const hostMemberId = randomUUID();
  const sessionId = randomUUID();
  const { raw: sessionToken, hash: tokenHash } = generateToken();
  const now = new Date();
  const expiresAt = computeOccasionExpiresAt(now, plannedStart);
  const csrf = deriveCsrfToken(sessionToken);

  await db.transaction(async (tx) => {
    await tx.insert(occasion).values({
      id: occasionId,
      title: input.title,
      areaLabel: input.areaLabel,
      targetSize: input.targetSize,
      originalLabel: input.originalLabel ?? null,
      originalStart,
      plannedStart,
      approvedContext: true,
      mode: "FIXTURE",
      state: "COLLECTING",
      rev: 1,
      lockedRoster: false,
      expiresAt,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(member).values({
      id: hostMemberId,
      occasionId,
      role: "HOST",
      status: "ACTIVE",
    });

    await tx.insert(session).values({
      id: sessionId,
      occasionId,
      memberId: hostMemberId,
      tokenHash,
      expiresAt,
    });
  });

  return {
    occasionId,
    memberId: hostMemberId,
    rev: 1,
    csrf,
    role: "HOST" as const,
    sessionToken,
    expiresAt: expiresAt.toISOString(),
  };
}

/**
 * Loads an occasion and active roster count and returns the zero-leak Shared DTO.
 * Never queries private inputs, approval counts, or proposal details on shared summary reads.
 */
export async function getSharedView(occasionId: string): Promise<SharedViewDto> {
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

  const activeMembers = await db
    .select({ id: member.id })
    .from(member)
    .where(and(eq(member.occasionId, occasionId), eq(member.status, "ACTIVE")));

  return toSharedDto(occ, activeMembers.length);
}

export function assertOccasionActive(expiresAt: Date, now = new Date()): void {
  if (expiresAt <= now) throw new AppError(410, "EXPIRED", "Occasion has expired.");
}

/**
 * Validates host permissions, revision, state, roster completeness, and confirmed inputs
 * before freezing. Uses an identical generic error whenever roster or inputs are incomplete
 * so the host cannot infer which participant has not yet submitted.
 */
export function assertCanFreezeRoster(params: {
  role: "HOST" | "MEMBER";
  expectedRev: number;
  actualRev: number;
  state: string;
  activeCount: number;
  targetSize: number;
  confirmedCount: number;
}): void {
  if (params.role !== "HOST") {
    throw new AppError(403, "ACCESS_DENIED", "Only the host can freeze the roster.");
  }
  if (params.expectedRev !== params.actualRev) {
    throw new AppError(409, "CONFLICT", "Occasion revision mismatch.");
  }
  if (params.state !== "COLLECTING") {
    throw new AppError(409, "CONFLICT", "Roster cannot be frozen in the current state.");
  }
  if (
    params.activeCount !== params.targetSize ||
    params.confirmedCount < params.activeCount
  ) {
    throw new AppError(
      409,
      "CONFLICT",
      "Roster cannot be frozen until all participants have joined and confirmed.",
    );
  }
}

/**
 * Freezes the occasion roster, locks membership, increments rev, and transitions to READY_TO_PLAN.
 * Requires active HOST role, matching expectedRev, full targetSize roster, and all confirmed inputs.
 */
export async function freezeRoster(
  occasionId: string,
  actorMemberId: string,
  expectedRev: number,
): Promise<SharedViewDto> {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1)
      .for("update");

    if (!occ) {
      throw new AppError(404, "NOT_FOUND", "Occasion not found.");
    }
    if (occ.expiresAt <= now) {
      throw new AppError(410, "EXPIRED", "Occasion has expired.");
    }

    const [actor] = await tx
      .select({ role: member.role, status: member.status })
      .from(member)
      .where(
        and(
          eq(member.occasionId, occasionId),
          eq(member.id, actorMemberId),
          eq(member.status, "ACTIVE"),
        ),
      )
      .limit(1);

    if (!actor || actor.role !== "HOST") {
      throw new AppError(403, "ACCESS_DENIED", "Only the host can freeze the roster.");
    }

    const activeMembers = await tx
      .select({ id: member.id })
      .from(member)
      .where(and(eq(member.occasionId, occasionId), eq(member.status, "ACTIVE")));

    const confirmedInputs = await tx
      .select({ memberId: privateInput.memberId })
      .from(privateInput)
      .where(eq(privateInput.occasionId, occasionId));

    assertCanFreezeRoster({
      role: actor.role,
      expectedRev,
      actualRev: occ.rev,
      state: occ.state,
      activeCount: activeMembers.length,
      targetSize: occ.targetSize,
      confirmedCount: confirmedInputs.length,
    });

    const [updated] = await tx
      .update(occasion)
      .set({
        lockedRoster: true,
        state: "READY_TO_PLAN",
        rev: occ.rev + 1,
        updatedAt: now,
      })
      .where(eq(occasion.id, occasionId))
      .returning();

    if (!updated) {
      throw new AppError(404, "NOT_FOUND", "Occasion not found.");
    }

    return toSharedDto(updated, activeMembers.length);
  });
}

export interface PatchOccasionInput {
  expectedRev: number;
  title?: string;
  areaLabel?: string;
  targetSize?: number;
  startAt?: string;
  originalLabel?: string | null;
  originalStart?: string | null;
  approvedContext?: true;
}

/**
 * Updates editable occasion metadata under expectedRev and row lock.
 * When edited while frozen or post-collect, resets state to COLLECTING, unlocks roster,
 * supersedes active plans/receipts, and increments rev (D09).
 */
export async function patchOccasion(
  occasionId: string,
  actorMemberId: string,
  input: PatchOccasionInput,
): Promise<SharedViewDto> {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1)
      .for("update");

    if (!occ) {
      throw new AppError(404, "NOT_FOUND", "Occasion not found.");
    }
    if (occ.expiresAt <= now) {
      throw new AppError(410, "EXPIRED", "Occasion has expired.");
    }
    if (occ.state === "CLOSED") {
      throw new AppError(409, "CONFLICT", "Closed occasions cannot be modified.");
    }
    if (occ.rev !== input.expectedRev) {
      throw new AppError(409, "CONFLICT", "Occasion revision mismatch.");
    }

    const [host] = await tx
      .select({ id: member.id })
      .from(member)
      .where(
        and(
          eq(member.occasionId, occasionId),
          eq(member.id, actorMemberId),
          eq(member.role, "HOST"),
          eq(member.status, "ACTIVE"),
        ),
      )
      .limit(1);

    if (!host) {
      throw new AppError(403, "ACCESS_DENIED", "Only the host can edit the occasion.");
    }

    const activeMembers = await tx
      .select({ id: member.id })
      .from(member)
      .where(and(eq(member.occasionId, occasionId), eq(member.status, "ACTIVE")));

    if (
      input.targetSize !== undefined &&
      input.targetSize < activeMembers.length
    ) {
      throw new AppError(
        409,
        "CONFLICT",
        "Target size cannot be smaller than active roster.",
      );
    }

    const nextPlannedStart =
      input.startAt !== undefined
        ? parseRequiredOffsetIso(input.startAt, "startAt")
        : occ.plannedStart;
    const nextOriginalStart =
      input.originalStart === undefined
        ? occ.originalStart
        : input.originalStart === null
          ? null
          : parseRequiredOffsetIso(input.originalStart, "originalStart");

    const nextExpiresAt =
      input.startAt !== undefined
        ? computeOccasionExpiresAt(occ.createdAt, nextPlannedStart)
        : occ.expiresAt;

    const needsReset = occ.lockedRoster || occ.state !== "COLLECTING";
    if (needsReset) {
      await tx
        .update(plan)
        .set({ state: "SUPERSEDED" })
        .where(and(eq(plan.occasionId, occasionId), eq(plan.state, "ACTIVE")));

      await tx
        .update(simReceipt)
        .set({ supersededAt: now })
        .where(and(eq(simReceipt.occasionId, occasionId), isNull(simReceipt.supersededAt)));
    }

    const [updated] = await tx
      .update(occasion)
      .set({
        title: input.title ?? occ.title,
        areaLabel: input.areaLabel ?? occ.areaLabel,
        targetSize: input.targetSize ?? occ.targetSize,
        plannedStart: nextPlannedStart,
        originalLabel:
          input.originalLabel !== undefined ? input.originalLabel : occ.originalLabel,
        originalStart: nextOriginalStart,
        expiresAt: nextExpiresAt,
        state: needsReset ? "COLLECTING" : occ.state,
        lockedRoster: needsReset ? false : occ.lockedRoster,
        currentPlanId: needsReset ? null : occ.currentPlanId,
        batchId: needsReset ? null : occ.batchId,
        rev: occ.rev + 1,
        updatedAt: now,
      })
      .where(eq(occasion.id, occasionId))
      .returning();

    if (!updated) {
      throw new AppError(404, "NOT_FOUND", "Occasion not found.");
    }

    return toSharedDto(updated, activeMembers.length);
  });
}

/**
 * Reopens a frozen or post-plan occasion back to COLLECTING under HOST + expectedRev checks.
 * Unlocks roster, supersedes active plans/receipts, clears plan/batch refs, and bumps rev.
 */
export async function reopenOccasion(
  occasionId: string,
  actorMemberId: string,
  expectedRev: number,
): Promise<SharedViewDto> {
  const db = getDb();
  const now = new Date();

  return db.transaction(async (tx) => {
    const [occ] = await tx
      .select()
      .from(occasion)
      .where(eq(occasion.id, occasionId))
      .limit(1)
      .for("update");

    if (!occ) {
      throw new AppError(404, "NOT_FOUND", "Occasion not found.");
    }
    if (occ.expiresAt <= now) {
      throw new AppError(410, "EXPIRED", "Occasion has expired.");
    }
    if (occ.state === "CLOSED") {
      throw new AppError(409, "CONFLICT", "Closed occasions cannot be reopened.");
    }
    if (occ.rev !== expectedRev) {
      throw new AppError(409, "CONFLICT", "Occasion revision mismatch.");
    }

    const [host] = await tx
      .select({ id: member.id })
      .from(member)
      .where(
        and(
          eq(member.occasionId, occasionId),
          eq(member.id, actorMemberId),
          eq(member.role, "HOST"),
          eq(member.status, "ACTIVE"),
        ),
      )
      .limit(1);

    if (!host) {
      throw new AppError(403, "ACCESS_DENIED", "Only the host can reopen the occasion.");
    }

    await tx
      .update(plan)
      .set({ state: "SUPERSEDED" })
      .where(and(eq(plan.occasionId, occasionId), eq(plan.state, "ACTIVE")));

    await tx
      .update(simReceipt)
      .set({ supersededAt: now })
      .where(and(eq(simReceipt.occasionId, occasionId), isNull(simReceipt.supersededAt)));

    const activeMembers = await tx
      .select({ id: member.id })
      .from(member)
      .where(and(eq(member.occasionId, occasionId), eq(member.status, "ACTIVE")));

    const [updated] = await tx
      .update(occasion)
      .set({
        state: "COLLECTING",
        lockedRoster: false,
        currentPlanId: null,
        batchId: null,
        rev: occ.rev + 1,
        updatedAt: now,
      })
      .where(eq(occasion.id, occasionId))
      .returning();

    if (!updated) {
      throw new AppError(404, "NOT_FOUND", "Occasion not found.");
    }

    return toSharedDto(updated, activeMembers.length);
  });
}

/**
 * Purges an occasion and clears circular FK references inside one transaction.
 * Restricted exclusively to the active HOST member of the occasion.
 */
export async function purgeOccasion(occasionId: string, actorMemberId: string) {
  const db = getDb();
  return db.transaction(async (tx) => {
    const [host] = await tx
      .select()
      .from(member)
      .where(
        and(
          eq(member.occasionId, occasionId),
          eq(member.id, actorMemberId),
          eq(member.role, "HOST"),
          eq(member.status, "ACTIVE"),
        ),
      )
      .limit(1);

    if (!host) {
      throw new AppError(403, "FORBIDDEN", "Only the active host can purge.");
    }

    await tx
      .update(occasion)
      .set({ batchId: null, currentPlanId: null })
      .where(eq(occasion.id, occasionId));

    await tx.delete(occasion).where(eq(occasion.id, occasionId));
    return { purged: true };
  });
}
