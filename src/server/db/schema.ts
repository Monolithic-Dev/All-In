/**
 * @file Drizzle PostgreSQL schema defining all 13 core AllIn tables + optional user_account.
 * Usage: Imported by `src/server/db/index.ts` and `drizzle.config.ts` to type queries
 * and generate SQL migrations matching `docs/contracts/schema_reference.sql`.
 */
import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  varchar,
  smallint,
  timestamp,
  boolean,
  text,
  bigint,
  integer,
  jsonb,
  customType,
  index,
  uniqueIndex,
  primaryKey,
  foreignKey,
  unique,
  check,
} from "drizzle-orm/pg-core";

/**
 * Custom Drizzle column adapter mapping PostgreSQL bytea columns to Node Buffers.
 * Used for fixed-length SHA-256 hashes, AES-256-GCM ciphertexts, IVs, auth tags,
 * and canonical HMAC digests without base64/text encoding overhead at rest.
 */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

/**
 * Root group dining occasion (planning session) with lifecycle state and revision.
 * Enforces group size 2..12, explicit adult/context consent, mode isolation,
 * monotonic rev counter, and <=24h automatic session expiry.
 */
export const occasion = pgTable(
  "occasion",
  {
    id: uuid("id").primaryKey(),
    title: varchar("title", { length: 80 }).notNull(),
    areaLabel: varchar("area_label", { length: 80 }).notNull(),
    targetSize: smallint("target_size").notNull(),
    originalLabel: varchar("original_label", { length: 80 }),
    originalStart: timestamp("original_start", { withTimezone: true }),
    plannedStart: timestamp("planned_start", { withTimezone: true }).notNull(),
    approvedContext: boolean("approved_context").notNull(),
    mode: text("mode", { enum: ["FIXTURE", "STAGING", "LIVE"] }).notNull(),
    state: text("state", {
      enum: [
        "COLLECTING",
        "READY_TO_PLAN",
        "PLAN_PROPOSED",
        "READY_SIM",
        "SIMULATED",
        "NEEDS_EVIDENCE",
        "UNRESOLVED",
        "STALE",
        "CLOSED",
      ],
    }).notNull(),
    rev: bigint("rev", { mode: "number" }).notNull().default(1),
    lockedRoster: boolean("locked_roster").notNull().default(false),
    batchId: uuid("batch_id"),
    currentPlanId: uuid("current_plan_id"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("occasion_expiry_idx").on(t.expiresAt),
    check("occasion_target_size_check", sql`${t.targetSize} BETWEEN 2 AND 12`),
    check("occasion_approved_context_check", sql`${t.approvedContext} = true`),
    check(
      "occasion_mode_check",
      sql`${t.mode} IN ('FIXTURE','STAGING','LIVE')`,
    ),
    check(
      "occasion_state_check",
      sql`${t.state} IN ('COLLECTING','READY_TO_PLAN','PLAN_PROPOSED','READY_SIM','SIMULATED','NEEDS_EVIDENCE','UNRESOLVED','STALE')`,
    ),
    check(
      "occasion_rev_check",
      sql`${t.rev} BETWEEN 1 AND 9007199254740991`,
    ),
    check(
      "occasion_expires_at_check",
      sql`${t.expiresAt} > ${t.createdAt} AND ${t.expiresAt} <= ${t.createdAt} + interval '24 hours'`,
    ),
  ],
);

/**
 * Participant belonging to a single occasion (either HOST or MEMBER).
 * Enforces composite (occasion_id, id) uniqueness for scoped child FKs and a
 * partial unique index allowing at most one ACTIVE HOST per occasion.
 */
export const member = pgTable(
  "member",
  {
    id: uuid("id").primaryKey(),
    occasionId: uuid("occasion_id")
      .notNull()
      .references(() => occasion.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["HOST", "MEMBER"] }).notNull(),
    status: text("status", { enum: ["ACTIVE", "WITHDRAWN"] }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("member_occasion_id_unique").on(t.occasionId, t.id),
    uniqueIndex("member_one_active_host")
      .on(t.occasionId)
      .where(sql`${t.role} = 'HOST' AND ${t.status} = 'ACTIVE'`),
    index("member_scope").on(t.occasionId, t.status),
    check("member_role_check", sql`${t.role} IN ('HOST','MEMBER')`),
    check("member_status_check", sql`${t.status} IN ('ACTIVE','WITHDRAWN')`),
  ],
);

/**
 * Single-use hashed invite token issued by an occasion host for a friend to join.
 * Stores only the 32-byte SHA-256 token digest (never raw token) alongside
 * expiration, redemption, and revocation timestamps to prevent replay.
 */
export const invite = pgTable(
  "invite",
  {
    id: uuid("id").primaryKey(),
    occasionId: uuid("occasion_id")
      .notNull()
      .references(() => occasion.id, { onDelete: "cascade" }),
    tokenHash: bytea("token_hash").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [
    index("invite_expiry_idx").on(t.expiresAt),
    check(
      "invite_token_hash_len_check",
      sql`octet_length(${t.tokenHash}) = 32`,
    ),
    check("invite_expires_at_check", sql`${t.expiresAt} > ${t.createdAt}`),
  ],
);

/**
 * Occasion-scoped authenticated session backed by an HttpOnly cookie bearer token.
 * Stores a 32-byte SHA-256 hash of the session secret, scoped strictly to one
 * member within one occasion, with explicit expiry and revocation tracking.
 */
export const session = pgTable(
  "session",
  {
    id: uuid("id").primaryKey(),
    occasionId: uuid("occasion_id").notNull(),
    memberId: uuid("member_id").notNull(),
    tokenHash: bytea("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    lastSeen: timestamp("last_seen", { withTimezone: true })
      .notNull()
      .defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      columns: [t.occasionId, t.memberId],
      foreignColumns: [member.occasionId, member.id],
    }).onDelete("cascade"),
    index("session_expiry_idx").on(t.expiresAt),
    check(
      "session_token_hash_len_check",
      sql`octet_length(${t.tokenHash}) = 32`,
    ),
  ],
);

/**
 * Member's confidential constraints (budget cap, diet, time window, permission).
 * Encrypted with AES-256-GCM (12-byte IV, 16-byte auth tag) bound via AAD to
 * occasion, member, and input version so neither peers nor DB dumps see budgets.
 */
export const privateInput = pgTable(
  "private_input",
  {
    memberId: uuid("member_id").primaryKey(),
    occasionId: uuid("occasion_id").notNull(),
    encryptedPayload: bytea("encrypted_payload").notNull(),
    iv: bytea("iv").notNull(),
    authTag: bytea("auth_tag").notNull(),
    keyId: text("key_id").notNull(),
    inputVersion: integer("input_version").notNull(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.occasionId, t.memberId],
      foreignColumns: [member.occasionId, member.id],
    }).onDelete("cascade"),
    check("private_input_iv_len_check", sql`octet_length(${t.iv}) = 12`),
    check(
      "private_input_auth_tag_len_check",
      sql`octet_length(${t.authTag}) = 16`,
    ),
    check("private_input_version_check", sql`${t.inputVersion} > 0`),
  ],
);

/**
 * Immutable snapshot container of candidate restaurant evidence for an occasion.
 * Locks FIXTURE-mode provenance, SHA-256 batch hash, and earliest expiry across
 * included facts so the deterministic solver evaluates a frozen input set.
 */
export const factBatch = pgTable(
  "fact_batch",
  {
    id: uuid("id").primaryKey(),
    occasionId: uuid("occasion_id")
      .notNull()
      .references(() => occasion.id, { onDelete: "cascade" }),
    revCreated: bigint("rev_created", { mode: "number" }).notNull(),
    mode: text("mode", { enum: ["FIXTURE"] }).notNull(),
    sourceSet: jsonb("source_set").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    batchHash: bytea("batch_hash").notNull(),
  },
  (t) => [
    unique("fact_batch_occasion_id_unique").on(t.occasionId, t.id),
    check("fact_batch_rev_check", sql`${t.revCreated} > 0`),
    check("fact_batch_mode_check", sql`${t.mode} = 'FIXTURE'`),
    check(
      "fact_batch_source_set_check",
      sql`jsonb_typeof(${t.sourceSet}) = 'array'`,
    ),
    check("fact_batch_hash_len_check", sql`octet_length(${t.batchHash}) = 32`),
    check("fact_batch_expires_at_check", sql`${t.expiresAt} > ${t.createdAt}`),
  ],
);

/**
 * Individual dated restaurant/travel evidence item inside an immutable fact_batch.
 * Covers MENU, CHARGE, ROUTE, SLOT, CAPACITY, or DIET with observed/expiry times
 * and contested flags so unknown or stale facts never count as passing.
 */
export const fact = pgTable(
  "fact",
  {
    id: uuid("id").primaryKey(),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => factBatch.id, { onDelete: "cascade" }),
    category: text("category", {
      enum: ["MENU", "CHARGE", "ROUTE", "SLOT", "CAPACITY", "DIET"],
    }).notNull(),
    evidenceRef: varchar("evidence_ref", { length: 160 }).notNull(),
    payloadJson: jsonb("payload_json").notNull(),
    provenance: text("provenance", { enum: ["FIXTURE", "MANUAL"] }).notNull(),
    observedAt: timestamp("observed_at", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    contested: boolean("contested").notNull().default(false),
  },
  (t) => [
    index("fact_batch_idx").on(t.batchId),
    check(
      "fact_category_check",
      sql`${t.category} IN ('MENU','CHARGE','ROUTE','SLOT','CAPACITY','DIET')`,
    ),
    check("fact_provenance_check", sql`${t.provenance} IN ('FIXTURE','MANUAL')`),
    check(
      "fact_payload_object_check",
      sql`jsonb_typeof(${t.payloadJson}) = 'object'`,
    ),
    check("fact_expires_at_check", sql`${t.expiresAt} > ${t.observedAt}`),
  ],
);

/**
 * Audit and quota ledger entry for a deterministic solver execution snapshot.
 * Keyed by a unique 32-byte fingerprint per occasion to enforce the 3-snapshot
 * lifetime cap, 60s cooldown, exact cache replay, and stale-finalize protection.
 */
export const solveRun = pgTable(
  "solve_run",
  {
    id: uuid("id").primaryKey(),
    occasionId: uuid("occasion_id").notNull(),
    batchId: uuid("batch_id").notNull(),
    snapshotRev: bigint("snapshot_rev", { mode: "number" }).notNull(),
    fingerprint: bytea("fingerprint").notNull(),
    status: text("status", {
      enum: ["PENDING", "SETTLED", "FAILED"],
    }).notNull(),
    summaryJson: jsonb("summary_json"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    unique("solve_run_occasion_fingerprint_unique").on(
      t.occasionId,
      t.fingerprint,
    ),
    foreignKey({
      columns: [t.occasionId, t.batchId],
      foreignColumns: [factBatch.occasionId, factBatch.id],
    }).onDelete("cascade"),
    index("solve_scope_idx").on(t.occasionId, t.createdAt),
    check("solve_run_rev_check", sql`${t.snapshotRev} > 0`),
    check(
      "solve_run_fingerprint_len_check",
      sql`octet_length(${t.fingerprint}) = 32`,
    ),
    check(
      "solve_run_status_check",
      sql`${t.status} IN ('PENDING','SETTLED','FAILED')`,
    ),
    check(
      "solve_run_summary_object_check",
      sql`${t.summaryJson} IS NULL OR jsonb_typeof(${t.summaryJson}) = 'object'`,
    ),
  ],
);

/**
 * Versioned group plan proposal derived from a frozen fact_batch and revision.
 * Stores only redacted shared venue/time JSON alongside a 32-byte canonical
 * HMAC-SHA256 digest and allows at most one ACTIVE plan per occasion.
 */
export const plan = pgTable(
  "plan",
  {
    id: uuid("id").primaryKey(),
    occasionId: uuid("occasion_id").notNull(),
    rev: bigint("rev", { mode: "number" }).notNull(),
    batchId: uuid("batch_id").notNull(),
    sharedPlanJson: jsonb("shared_plan_json").notNull(),
    internalHmac: bytea("internal_hmac").notNull(),
    validUntil: timestamp("valid_until", { withTimezone: true }).notNull(),
    state: text("state", { enum: ["ACTIVE", "SUPERSEDED"] }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("plan_occasion_id_unique").on(t.occasionId, t.id),
    unique("plan_occasion_rev_unique").on(t.occasionId, t.rev),
    uniqueIndex("plan_one_active")
      .on(t.occasionId)
      .where(sql`${t.state} = 'ACTIVE'`),
    foreignKey({
      columns: [t.occasionId, t.batchId],
      foreignColumns: [factBatch.occasionId, factBatch.id],
    }).onDelete("cascade"),
    check("plan_rev_check", sql`${t.rev} > 0`),
    check(
      "plan_shared_object_check",
      sql`jsonb_typeof(${t.sharedPlanJson}) = 'object'`,
    ),
    check("plan_hmac_len_check", sql`octet_length(${t.internalHmac}) = 32`),
    check("plan_state_check", sql`${t.state} IN ('ACTIVE','SUPERSEDED')`),
  ],
);

/**
 * Per-member private meal, itemized upper cost, and travel timeline for a plan.
 * Encrypted with AES-256-GCM so each participant inspects only their own meal
 * assignment and cascades on member withdrawal or plan deletion.
 */
export const assignment = pgTable(
  "assignment",
  {
    occasionId: uuid("occasion_id").notNull(),
    planId: uuid("plan_id").notNull(),
    memberId: uuid("member_id").notNull(),
    encryptedPayload: bytea("encrypted_payload").notNull(),
    iv: bytea("iv").notNull(),
    authTag: bytea("auth_tag").notNull(),
    keyId: text("key_id").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.planId, t.memberId] }),
    foreignKey({
      columns: [t.occasionId, t.planId],
      foreignColumns: [plan.occasionId, plan.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.occasionId, t.memberId],
      foreignColumns: [member.occasionId, member.id],
    }).onDelete("cascade"),
    index("assignment_member_idx").on(t.memberId),
    check("assignment_iv_len_check", sql`octet_length(${t.iv}) = 12`),
    check(
      "assignment_auth_tag_len_check",
      sql`octet_length(${t.authTag}) = 16`,
    ),
  ],
);

/**
 * Explicit ACCEPT or DECLINE consent record bound to a specific plan and revision.
 * Enforces one decision per (plan_id, member_id) and never exposes vote counts
 * or declining member identities in shared API responses.
 */
export const approval = pgTable(
  "approval",
  {
    occasionId: uuid("occasion_id").notNull(),
    planId: uuid("plan_id").notNull(),
    memberId: uuid("member_id").notNull(),
    rev: bigint("rev", { mode: "number" }).notNull(),
    decision: text("decision", { enum: ["ACCEPT", "DECLINE"] }).notNull(),
    decidedAt: timestamp("decided_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.planId, t.memberId] }),
    foreignKey({
      columns: [t.occasionId, t.planId],
      foreignColumns: [plan.occasionId, plan.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.occasionId, t.memberId],
      foreignColumns: [member.occasionId, member.id],
    }).onDelete("cascade"),
    index("approval_member_idx").on(t.memberId),
    check("approval_rev_check", sql`${t.rev} > 0`),
    check(
      "approval_decision_check",
      sql`${t.decision} IN ('ACCEPT','DECLINE')`,
    ),
  ],
);

/**
 * Local simulated reservation summary generated once unanimous consent is reached.
 * Enforces a SIM- prefix (never a live Swiggy orderId), at most one receipt per
 * plan, and superseded_at tracking if later edits invalidate the plan.
 */
export const simReceipt = pgTable(
  "sim_receipt",
  {
    id: uuid("id").primaryKey(),
    occasionId: uuid("occasion_id").notNull(),
    planId: uuid("plan_id").notNull().unique(),
    rev: bigint("rev", { mode: "number" }).notNull(),
    reference: varchar("reference", { length: 64 }).notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    publicSummaryJson: jsonb("public_summary_json").notNull(),
    supersededAt: timestamp("superseded_at", { withTimezone: true }),
  },
  (t) => [
    unique("sim_receipt_occasion_id_unique").on(t.occasionId, t.id),
    foreignKey({
      columns: [t.occasionId, t.planId],
      foreignColumns: [plan.occasionId, plan.id],
    }).onDelete("cascade"),
    check("sim_receipt_rev_check", sql`${t.rev} > 0`),
    check(
      "sim_receipt_reference_prefix_check",
      sql`${t.reference} LIKE 'SIM-%'`,
    ),
    check(
      "sim_receipt_summary_object_check",
      sql`jsonb_typeof(${t.publicSummaryJson}) = 'object'`,
    ),
  ],
);

/**
 * Idempotency key ledger preventing duplicate simulated receipts on network retries.
 * Stores 32-byte hashed key and canonical request digest per actor/action so exact
 * retries return the existing receipt while altered payloads fail with 409.
 */
export const idempotency = pgTable(
  "idempotency",
  {
    occasionId: uuid("occasion_id").notNull(),
    actorMemberId: uuid("actor_member_id").notNull(),
    keyHash: bytea("key_hash").notNull(),
    action: text("action", { enum: ["SIM_RECEIPT"] }).notNull(),
    requestDigest: bytea("request_digest").notNull(),
    resultingReceiptId: uuid("resulting_receipt_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.actorMemberId, t.action, t.keyHash] }),
    foreignKey({
      columns: [t.occasionId, t.actorMemberId],
      foreignColumns: [member.occasionId, member.id],
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.occasionId, t.resultingReceiptId],
      foreignColumns: [simReceipt.occasionId, simReceipt.id],
    }).onDelete("cascade"),
    check(
      "idempotency_key_hash_len_check",
      sql`octet_length(${t.keyHash}) = 32`,
    ),
    check("idempotency_action_check", sql`${t.action} = 'SIM_RECEIPT'`),
    check(
      "idempotency_digest_len_check",
      sql`octet_length(${t.requestDigest}) = 32`,
    ),
  ],
);

/**
 * Optional saved user profile account for post-P0 convenience defaults (Phase 08).
 * Kept completely decoupled from the zero-registration-wall occasion/invite flow
 * so P0 guests never have to create accounts to join or vote privately.
 */
export const userAccount = pgTable("user_account", {
  id: uuid("id").primaryKey(),
  email: varchar("email", { length: 160 }).notNull().unique(),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  defaultArea: varchar("default_area", { length: 80 })
    .notNull()
    .default("Indiranagar, Bengaluru"),
  defaultBudgetPaise: integer("default_budget_paise").notNull().default(60000),
  dietaryPreferences: jsonb("dietary_preferences").notNull().default([]),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * Revocable account session for password-authenticated users.
 * Only a SHA-256 token digest is stored; the raw bearer token remains in an
 * HttpOnly cookie. Expiry and revocation are checked on every account request
 * so logout invalidates the server-side session as well as the browser cookie.
 */
export const userSession = pgTable(
  "user_session",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    tokenHash: bytea("token_hash").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSeen: timestamp("last_seen", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [
    index("user_session_user_idx").on(t.userId, t.revokedAt),
    index("user_session_expiry_idx").on(t.expiresAt),
    check("user_session_token_hash_len_check", sql`octet_length(${t.tokenHash}) = 32`),
    check("user_session_expiry_check", sql`${t.expiresAt} > ${t.createdAt}`),
  ],
);

/**
 * Encrypted third-party provider credentials owned by one AllIn account.
 * Raw OAuth tokens never reach the browser or a query response; only the
 * encrypted AES-GCM payload is persisted, bound to the account and provider.
 */
export const providerConnection = pgTable(
  "provider_connection",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => userAccount.id, { onDelete: "cascade" }),
    provider: text("provider", { enum: ["SWIGGY"] }).notNull(),
    encryptedPayload: bytea("encrypted_payload").notNull(),
    iv: bytea("iv").notNull(),
    authTag: bytea("auth_tag").notNull(),
    keyId: text("key_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("provider_connection_user_provider_unique").on(t.userId, t.provider),
    index("provider_connection_user_idx").on(t.userId, t.provider),
    check("provider_connection_provider_check", sql`${t.provider} = 'SWIGGY'`),
    check("provider_connection_iv_len_check", sql`octet_length(${t.iv}) = 12`),
    check(
      "provider_connection_auth_tag_len_check",
      sql`octet_length(${t.authTag}) = 16`,
    ),
  ],
);
