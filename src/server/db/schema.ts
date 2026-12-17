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
  primaryKey,
  foreignKey,
  unique,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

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
  (t) => [index("occasion_expiry_idx").on(t.expiresAt)],
);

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
    index("member_scope").on(t.occasionId, t.status),
  ],
);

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
  (t) => [index("invite_expiry_idx").on(t.expiresAt)],
);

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
  ],
);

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
  ],
);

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
  (t) => [unique("fact_batch_occasion_id_unique").on(t.occasionId, t.id)],
);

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
  (t) => [index("fact_batch_idx").on(t.batchId)],
);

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
  ],
);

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
    foreignKey({
      columns: [t.occasionId, t.batchId],
      foreignColumns: [factBatch.occasionId, factBatch.id],
    }).onDelete("cascade"),
  ],
);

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
  ],
);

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
  ],
);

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
  ],
);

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
  ],
);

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
