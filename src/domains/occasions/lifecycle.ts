/**
 * @file Occasion lifecycle domain module for creation, zero-leak Shared DTO reads, and purging.
 * Usage: Re-exported via `src/domains/occasions/service.ts` for `/api/v1/occasions` handlers.
 */
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import { member, occasion, session } from "@/server/db/schema";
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

  const activeMembers = await db
    .select({ id: member.id })
    .from(member)
    .where(and(eq(member.occasionId, occasionId), eq(member.status, "ACTIVE")));

  return toSharedDto(occ, activeMembers.length);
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
