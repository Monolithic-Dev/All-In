CREATE TABLE "approval" (
	"occasion_id" uuid NOT NULL,
	"plan_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"rev" bigint NOT NULL,
	"decision" text NOT NULL,
	"decided_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "approval_plan_id_member_id_pk" PRIMARY KEY("plan_id","member_id")
);
--> statement-breakpoint
CREATE TABLE "assignment" (
	"occasion_id" uuid NOT NULL,
	"plan_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"encrypted_payload" "bytea" NOT NULL,
	"iv" "bytea" NOT NULL,
	"auth_tag" "bytea" NOT NULL,
	"key_id" text NOT NULL,
	CONSTRAINT "assignment_plan_id_member_id_pk" PRIMARY KEY("plan_id","member_id")
);
--> statement-breakpoint
CREATE TABLE "fact" (
	"id" uuid PRIMARY KEY NOT NULL,
	"batch_id" uuid NOT NULL,
	"category" text NOT NULL,
	"evidence_ref" varchar(160) NOT NULL,
	"payload_json" jsonb NOT NULL,
	"provenance" text NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"contested" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fact_batch" (
	"id" uuid PRIMARY KEY NOT NULL,
	"occasion_id" uuid NOT NULL,
	"rev_created" bigint NOT NULL,
	"mode" text NOT NULL,
	"source_set" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"batch_hash" "bytea" NOT NULL,
	CONSTRAINT "fact_batch_occasion_id_unique" UNIQUE("occasion_id","id")
);
--> statement-breakpoint
CREATE TABLE "idempotency" (
	"occasion_id" uuid NOT NULL,
	"actor_member_id" uuid NOT NULL,
	"key_hash" "bytea" NOT NULL,
	"action" text NOT NULL,
	"request_digest" "bytea" NOT NULL,
	"resulting_receipt_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "idempotency_actor_member_id_action_key_hash_pk" PRIMARY KEY("actor_member_id","action","key_hash")
);
--> statement-breakpoint
CREATE TABLE "invite" (
	"id" uuid PRIMARY KEY NOT NULL,
	"occasion_id" uuid NOT NULL,
	"token_hash" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"redeemed_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "invite_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "member" (
	"id" uuid PRIMARY KEY NOT NULL,
	"occasion_id" uuid NOT NULL,
	"role" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "member_occasion_id_unique" UNIQUE("occasion_id","id")
);
--> statement-breakpoint
CREATE TABLE "occasion" (
	"id" uuid PRIMARY KEY NOT NULL,
	"title" varchar(80) NOT NULL,
	"area_label" varchar(80) NOT NULL,
	"target_size" smallint NOT NULL,
	"original_label" varchar(80),
	"original_start" timestamp with time zone,
	"planned_start" timestamp with time zone NOT NULL,
	"approved_context" boolean NOT NULL,
	"mode" text NOT NULL,
	"state" text NOT NULL,
	"rev" bigint DEFAULT 1 NOT NULL,
	"locked_roster" boolean DEFAULT false NOT NULL,
	"batch_id" uuid,
	"current_plan_id" uuid,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "plan" (
	"id" uuid PRIMARY KEY NOT NULL,
	"occasion_id" uuid NOT NULL,
	"rev" bigint NOT NULL,
	"batch_id" uuid NOT NULL,
	"shared_plan_json" jsonb NOT NULL,
	"internal_hmac" "bytea" NOT NULL,
	"valid_until" timestamp with time zone NOT NULL,
	"state" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plan_occasion_id_unique" UNIQUE("occasion_id","id"),
	CONSTRAINT "plan_occasion_rev_unique" UNIQUE("occasion_id","rev")
);
--> statement-breakpoint
CREATE TABLE "private_input" (
	"member_id" uuid PRIMARY KEY NOT NULL,
	"occasion_id" uuid NOT NULL,
	"encrypted_payload" "bytea" NOT NULL,
	"iv" "bytea" NOT NULL,
	"auth_tag" "bytea" NOT NULL,
	"key_id" text NOT NULL,
	"input_version" integer NOT NULL,
	"confirmed_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" uuid PRIMARY KEY NOT NULL,
	"occasion_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"token_hash" "bytea" NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"last_seen" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "session_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "sim_receipt" (
	"id" uuid PRIMARY KEY NOT NULL,
	"occasion_id" uuid NOT NULL,
	"plan_id" uuid NOT NULL,
	"rev" bigint NOT NULL,
	"reference" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"public_summary_json" jsonb NOT NULL,
	"superseded_at" timestamp with time zone,
	CONSTRAINT "sim_receipt_plan_id_unique" UNIQUE("plan_id"),
	CONSTRAINT "sim_receipt_reference_unique" UNIQUE("reference"),
	CONSTRAINT "sim_receipt_occasion_id_unique" UNIQUE("occasion_id","id")
);
--> statement-breakpoint
CREATE TABLE "solve_run" (
	"id" uuid PRIMARY KEY NOT NULL,
	"occasion_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	"snapshot_rev" bigint NOT NULL,
	"fingerprint" "bytea" NOT NULL,
	"status" text NOT NULL,
	"summary_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "solve_run_occasion_fingerprint_unique" UNIQUE("occasion_id","fingerprint")
);
--> statement-breakpoint
ALTER TABLE "approval" ADD CONSTRAINT "approval_occasion_id_plan_id_plan_occasion_id_id_fk" FOREIGN KEY ("occasion_id","plan_id") REFERENCES "public"."plan"("occasion_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approval" ADD CONSTRAINT "approval_occasion_id_member_id_member_occasion_id_id_fk" FOREIGN KEY ("occasion_id","member_id") REFERENCES "public"."member"("occasion_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignment" ADD CONSTRAINT "assignment_occasion_id_plan_id_plan_occasion_id_id_fk" FOREIGN KEY ("occasion_id","plan_id") REFERENCES "public"."plan"("occasion_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignment" ADD CONSTRAINT "assignment_occasion_id_member_id_member_occasion_id_id_fk" FOREIGN KEY ("occasion_id","member_id") REFERENCES "public"."member"("occasion_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fact" ADD CONSTRAINT "fact_batch_id_fact_batch_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."fact_batch"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fact_batch" ADD CONSTRAINT "fact_batch_occasion_id_occasion_id_fk" FOREIGN KEY ("occasion_id") REFERENCES "public"."occasion"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "idempotency" ADD CONSTRAINT "idempotency_occasion_id_actor_member_id_member_occasion_id_id_fk" FOREIGN KEY ("occasion_id","actor_member_id") REFERENCES "public"."member"("occasion_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "idempotency" ADD CONSTRAINT "idempotency_occasion_id_resulting_receipt_id_sim_receipt_occasion_id_id_fk" FOREIGN KEY ("occasion_id","resulting_receipt_id") REFERENCES "public"."sim_receipt"("occasion_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invite" ADD CONSTRAINT "invite_occasion_id_occasion_id_fk" FOREIGN KEY ("occasion_id") REFERENCES "public"."occasion"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_occasion_id_occasion_id_fk" FOREIGN KEY ("occasion_id") REFERENCES "public"."occasion"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plan" ADD CONSTRAINT "plan_occasion_id_batch_id_fact_batch_occasion_id_id_fk" FOREIGN KEY ("occasion_id","batch_id") REFERENCES "public"."fact_batch"("occasion_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "private_input" ADD CONSTRAINT "private_input_occasion_id_member_id_member_occasion_id_id_fk" FOREIGN KEY ("occasion_id","member_id") REFERENCES "public"."member"("occasion_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_occasion_id_member_id_member_occasion_id_id_fk" FOREIGN KEY ("occasion_id","member_id") REFERENCES "public"."member"("occasion_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sim_receipt" ADD CONSTRAINT "sim_receipt_occasion_id_plan_id_plan_occasion_id_id_fk" FOREIGN KEY ("occasion_id","plan_id") REFERENCES "public"."plan"("occasion_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solve_run" ADD CONSTRAINT "solve_run_occasion_id_batch_id_fact_batch_occasion_id_id_fk" FOREIGN KEY ("occasion_id","batch_id") REFERENCES "public"."fact_batch"("occasion_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "approval_member_idx" ON "approval" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX "assignment_member_idx" ON "assignment" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX "fact_batch_idx" ON "fact" USING btree ("batch_id");--> statement-breakpoint
CREATE INDEX "invite_expiry_idx" ON "invite" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "member_scope" ON "member" USING btree ("occasion_id","status");--> statement-breakpoint
CREATE INDEX "occasion_expiry_idx" ON "occasion" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "session_expiry_idx" ON "session" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "solve_scope_idx" ON "solve_run" USING btree ("occasion_id","created_at");