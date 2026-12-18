/**
 * @file Fixture-only CLI and deterministic data builder for canonical demo_scenario.json.
 * Usage: Run `pnpm db:seed:fixture` (only when APP_MODE=FIXTURE) to idempotently seed
 * the synthetic 6-member Saturday lunch scenario into PostgreSQL for local testing/demos.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import { closeDb, getDb } from "../src/server/db";
import {
  fact,
  factBatch,
  member,
  occasion,
  privateInput,
} from "../src/server/db/schema";
import { getEnv } from "../src/server/env";
import { encryptJson } from "../src/server/security/crypto";

const candidateSchema = z.object({
  venueId: z.string().min(1),
  label: z.string().min(1),
  startAt: z.string().datetime({ offset: true }),
  mealPaise: z.number().int().nonnegative(),
  taxPaise: z.number().int().nonnegative(),
  mandatoryPaise: z.number().int().nonnegative(),
  bookingPaise: z.number().int().nonnegative(),
  travelPaise: z.number().int().nonnegative(),
  durationMin: z.number().int().nonnegative(),
  returnUpperMin: z.number().int().nonnegative(),
  bufferMin: z.number().int().nonnegative(),
  capacity: z.number().int().positive(),
  slotKnown: z.boolean(),
  dietKnown: z.boolean(),
  mealAdequate: z.boolean(),
  validUntil: z.string().datetime({ offset: true }),
});

const scenarioSchema = z.object({
  mode: z.literal("FIXTURE"),
  statement: z.string().min(1),
  clock: z.string().datetime({ offset: true }),
  eventExpiry: z.string().datetime({ offset: true }),
  original: z.object({
    venueId: z.string().min(1),
    startAt: z.string().datetime({ offset: true }),
    label: z.string().min(1),
  }),
  members: z
    .array(
      z.object({
        id: z.string().min(1),
        capPaise: z.number().int().nonnegative(),
      }),
    )
    .min(2)
    .max(12),
  memberDefaults: z.object({
    permitted: z.boolean(),
    earliest: z.string().datetime({ offset: true }),
    latest: z.string().datetime({ offset: true }),
    outboundUpperMin: z.number().int().nonnegative(),
    restrictions: z.array(z.string()),
    acceptedMealTypes: z.array(z.string()),
  }),
  candidates: z.array(candidateSchema).min(1),
});

export type CanonicalFixtureScenario = z.infer<typeof scenarioSchema>;

/**
 * Verifies that fixture seeding is strictly limited to FIXTURE runtime mode.
 * Throws immediately if called under LIVE or STAGING mode so synthetic data
 * can never contaminate non-fixture environments.
 */
export function assertFixtureSeedAllowed(mode: string): void {
  if (mode !== "FIXTURE") {
    throw new Error(
      `Refusing to seed fixture data in ${mode} mode; APP_MODE must be FIXTURE.`,
    );
  }
}

/**
 * Loads and validates the canonical 6-member scenario from docs/templates/demo_scenario.json.
 * Guarantees the fixture JSON matches expected synthetic bounds before building
 * database records or running offline seed checks.
 */
export function loadCanonicalFixtureScenario(
  filePath: string = path.resolve(
    process.cwd(),
    "docs",
    "templates",
    "demo_scenario.json",
  ),
): CanonicalFixtureScenario {
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown;
  return scenarioSchema.parse(raw);
}

/**
 * Derives a stable RFC-4122-shaped UUID from a deterministic seed label.
 * Allows repeated executions of `pnpm db:seed:fixture` to produce identical IDs
 * for idempotent onConflictDoNothing database inserts.
 */
function deterministicUuid(seedLabel: string): string {
  const hex = createHash("sha256")
    .update(`allin-fixture:${seedLabel}`)
    .digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/**
 * Transforms a validated canonical scenario into deterministic PostgreSQL seed rows.
 * Produces one FIXTURE occasion, 6 members (first member HOST), private constraint
 * payloads, and an immutable fact_batch with dated MENU/CHARGE/ROUTE/SLOT/CAPACITY/DIET facts.
 */
export function buildFixtureSeedData(scenario: CanonicalFixtureScenario) {
  const occasionId = deterministicUuid("occasion:canonical-saturday-lunch");
  const batchId = deterministicUuid("batch:canonical-v1");
  const createdAt = new Date(scenario.clock);
  const expiresAt = new Date(scenario.eventExpiry);
  const plannedStart = new Date(scenario.original.startAt);

  const occasionRow = {
    id: occasionId,
    title: scenario.original.label,
    areaLabel: "Coimbatore (Synthetic)",
    targetSize: scenario.members.length,
    originalLabel: scenario.original.label,
    originalStart: plannedStart,
    plannedStart,
    approvedContext: true,
    mode: "FIXTURE" as const,
    state: "COLLECTING" as const,
    rev: 1,
    lockedRoster: false,
    batchId: null,
    currentPlanId: null,
    expiresAt,
    createdAt,
    updatedAt: createdAt,
  };

  const memberRows = scenario.members.map((m, idx) => ({
    id: deterministicUuid(`member:${m.id}`),
    occasionId,
    role: (idx === 0 ? "HOST" : "MEMBER") as "HOST" | "MEMBER",
    status: "ACTIVE" as const,
    createdAt,
    privatePayload: {
      budgetPaise: m.capPaise,
      acceptedMealTypes: ["VEGETARIAN"],
      restrictions: ["VEGETARIAN_ONLY"],
      preferredTags: ["SOUTH_INDIAN"],
      windowStart: scenario.memberDefaults.earliest,
      windowEnd: scenario.memberDefaults.latest,
      returnBy: scenario.memberDefaults.latest,
      outboundUpperMin: scenario.memberDefaults.outboundUpperMin,
      returnUpperMin: 60,
      transportUpperPaise: 5000,
      permitted: scenario.memberDefaults.permitted,
      confirmed: true,
    },
  }));

  const batchHash = createHash("sha256")
    .update(JSON.stringify(scenario.candidates))
    .digest();

  const factBatchRow = {
    id: batchId,
    occasionId,
    revCreated: 1,
    mode: "FIXTURE" as const,
    sourceSet: ["docs/templates/demo_scenario.json"],
    createdAt,
    expiresAt,
    batchHash,
  };

  const factRows = scenario.candidates.flatMap((c) => {
    const validUntil = new Date(c.validUntil);
    const slotEndIso = new Date(
      new Date(c.startAt).getTime() + c.durationMin * 60_000,
    ).toISOString();

    return [
      {
        id: deterministicUuid(`fact:menu:${c.venueId}`),
        batchId,
        category: "MENU" as const,
        evidenceRef: `fixture:${c.venueId}:menu`,
        payloadJson: {
          venueId: c.venueId,
          venueName: c.label,
          mealPaise: c.mealPaise,
          mealAdequate: c.mealAdequate,
        },
        provenance: "FIXTURE" as const,
        observedAt: createdAt,
        expiresAt: validUntil,
        contested: false,
      },
      {
        id: deterministicUuid(`fact:charge:${c.venueId}`),
        batchId,
        category: "CHARGE" as const,
        evidenceRef: `fixture:${c.venueId}:charge`,
        payloadJson: {
          venueId: c.venueId,
          taxPaise: c.taxPaise,
          mandatoryPaise: c.mandatoryPaise,
          bookingPaise: c.bookingPaise,
        },
        provenance: "FIXTURE" as const,
        observedAt: createdAt,
        expiresAt: validUntil,
        contested: false,
      },
      {
        id: deterministicUuid(`fact:route:${c.venueId}`),
        batchId,
        category: "ROUTE" as const,
        evidenceRef: `fixture:${c.venueId}:route`,
        payloadJson: {
          venueId: c.venueId,
          travelPaise: c.travelPaise,
          returnUpperMin: c.returnUpperMin,
          bufferMin: c.bufferMin,
        },
        provenance: "FIXTURE" as const,
        observedAt: createdAt,
        expiresAt: validUntil,
        contested: false,
      },
      {
        id: deterministicUuid(`fact:slot:${c.venueId}`),
        batchId,
        category: "SLOT" as const,
        evidenceRef: `fixture:${c.venueId}:slot`,
        payloadJson: {
          venueId: c.venueId,
          slotStartIso: c.startAt,
          slotEndIso,
          slotKnown: c.slotKnown,
        },
        provenance: "FIXTURE" as const,
        observedAt: createdAt,
        expiresAt: validUntil,
        contested: false,
      },
      {
        id: deterministicUuid(`fact:capacity:${c.venueId}`),
        batchId,
        category: "CAPACITY" as const,
        evidenceRef: `fixture:${c.venueId}:capacity`,
        payloadJson: {
          venueId: c.venueId,
          maxCapacity: c.capacity,
        },
        provenance: "FIXTURE" as const,
        observedAt: createdAt,
        expiresAt: validUntil,
        contested: false,
      },
      {
        id: deterministicUuid(`fact:diet:${c.venueId}`),
        batchId,
        category: "DIET" as const,
        evidenceRef: `fixture:${c.venueId}:diet`,
        payloadJson: {
          venueId: c.venueId,
          dietKnown: c.dietKnown,
          supportedRestrictions: ["VEGETARIAN_ONLY"],
        },
        provenance: "FIXTURE" as const,
        observedAt: createdAt,
        expiresAt: validUntil,
        contested: false,
      },
    ];
  });

  return {
    occasion: occasionRow,
    members: memberRows,
    factBatch: factBatchRow,
    facts: factRows,
  };
}

/**
 * Seeds the canonical fixture scenario into PostgreSQL inside a single transaction.
 * Refuses execution outside FIXTURE mode, encrypts private constraints with AAD,
 * and uses onConflictDoNothing for safe idempotent re-runs.
 */
export async function runFixtureSeed(): Promise<void> {
  const env = getEnv();
  assertFixtureSeedAllowed(env.APP_MODE);

  const scenario = loadCanonicalFixtureScenario();
  const data = buildFixtureSeedData(scenario);
  const db = getDb();

  await db.transaction(async (tx) => {
    await tx.insert(occasion).values(data.occasion).onConflictDoNothing();

    for (const m of data.members) {
      await tx
        .insert(member)
        .values({
          id: m.id,
          occasionId: m.occasionId,
          role: m.role,
          status: m.status,
          createdAt: m.createdAt,
        })
        .onConflictDoNothing();

      const aad = `private_input:${m.occasionId}:${m.id}:1`;
      const encrypted = encryptJson(m.privatePayload, aad);
      await tx
        .insert(privateInput)
        .values({
          memberId: m.id,
          occasionId: m.occasionId,
          encryptedPayload: encrypted.encryptedPayload,
          iv: encrypted.iv,
          authTag: encrypted.authTag,
          keyId: encrypted.keyId,
          inputVersion: 1,
          confirmedAt: m.createdAt,
        })
        .onConflictDoNothing();
    }

    await tx.insert(factBatch).values(data.factBatch).onConflictDoNothing();
    for (const f of data.facts) {
      await tx.insert(fact).values(f).onConflictDoNothing();
    }
  });
}

const isDirectExecution =
  typeof process.argv[1] === "string" &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectExecution) {
  runFixtureSeed()
    .then(async () => {
      console.log("Seeded canonical FIXTURE scenario (synthetic data only).");
      await closeDb();
    })
    .catch(async (err) => {
      console.error("Fixture seed failed:", err instanceof Error ? err.message : err);
      await closeDb();
      process.exit(1);
    });
}
