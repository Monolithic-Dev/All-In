CREATE UNIQUE INDEX "member_one_active_host" ON "member" USING btree ("occasion_id") WHERE "member"."role" = 'HOST' AND "member"."status" = 'ACTIVE';--> statement-breakpoint
CREATE UNIQUE INDEX "plan_one_active" ON "plan" USING btree ("occasion_id") WHERE "plan"."state" = 'ACTIVE';--> statement-breakpoint
ALTER TABLE "approval" ADD CONSTRAINT "approval_rev_check" CHECK ("approval"."rev" > 0);--> statement-breakpoint
ALTER TABLE "approval" ADD CONSTRAINT "approval_decision_check" CHECK ("approval"."decision" IN ('ACCEPT','DECLINE'));--> statement-breakpoint
ALTER TABLE "assignment" ADD CONSTRAINT "assignment_iv_len_check" CHECK (octet_length("assignment"."iv") = 12);--> statement-breakpoint
ALTER TABLE "assignment" ADD CONSTRAINT "assignment_auth_tag_len_check" CHECK (octet_length("assignment"."auth_tag") = 16);--> statement-breakpoint
ALTER TABLE "fact" ADD CONSTRAINT "fact_category_check" CHECK ("fact"."category" IN ('MENU','CHARGE','ROUTE','SLOT','CAPACITY','DIET'));--> statement-breakpoint
ALTER TABLE "fact" ADD CONSTRAINT "fact_provenance_check" CHECK ("fact"."provenance" IN ('FIXTURE','MANUAL'));--> statement-breakpoint
ALTER TABLE "fact" ADD CONSTRAINT "fact_payload_object_check" CHECK (jsonb_typeof("fact"."payload_json") = 'object');--> statement-breakpoint
ALTER TABLE "fact" ADD CONSTRAINT "fact_expires_at_check" CHECK ("fact"."expires_at" > "fact"."observed_at");--> statement-breakpoint
ALTER TABLE "fact_batch" ADD CONSTRAINT "fact_batch_rev_check" CHECK ("fact_batch"."rev_created" > 0);--> statement-breakpoint
ALTER TABLE "fact_batch" ADD CONSTRAINT "fact_batch_mode_check" CHECK ("fact_batch"."mode" = 'FIXTURE');--> statement-breakpoint
ALTER TABLE "fact_batch" ADD CONSTRAINT "fact_batch_source_set_check" CHECK (jsonb_typeof("fact_batch"."source_set") = 'array');--> statement-breakpoint
ALTER TABLE "fact_batch" ADD CONSTRAINT "fact_batch_hash_len_check" CHECK (octet_length("fact_batch"."batch_hash") = 32);--> statement-breakpoint
ALTER TABLE "fact_batch" ADD CONSTRAINT "fact_batch_expires_at_check" CHECK ("fact_batch"."expires_at" > "fact_batch"."created_at");--> statement-breakpoint
ALTER TABLE "idempotency" ADD CONSTRAINT "idempotency_key_hash_len_check" CHECK (octet_length("idempotency"."key_hash") = 32);--> statement-breakpoint
ALTER TABLE "idempotency" ADD CONSTRAINT "idempotency_action_check" CHECK ("idempotency"."action" = 'SIM_RECEIPT');--> statement-breakpoint
ALTER TABLE "idempotency" ADD CONSTRAINT "idempotency_digest_len_check" CHECK (octet_length("idempotency"."request_digest") = 32);--> statement-breakpoint
ALTER TABLE "invite" ADD CONSTRAINT "invite_token_hash_len_check" CHECK (octet_length("invite"."token_hash") = 32);--> statement-breakpoint
ALTER TABLE "invite" ADD CONSTRAINT "invite_expires_at_check" CHECK ("invite"."expires_at" > "invite"."created_at");--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_role_check" CHECK ("member"."role" IN ('HOST','MEMBER'));--> statement-breakpoint
ALTER TABLE "member" ADD CONSTRAINT "member_status_check" CHECK ("member"."status" IN ('ACTIVE','WITHDRAWN'));--> statement-breakpoint
ALTER TABLE "occasion" ADD CONSTRAINT "occasion_target_size_check" CHECK ("occasion"."target_size" BETWEEN 2 AND 12);--> statement-breakpoint
ALTER TABLE "occasion" ADD CONSTRAINT "occasion_approved_context_check" CHECK ("occasion"."approved_context" = true);--> statement-breakpoint
ALTER TABLE "occasion" ADD CONSTRAINT "occasion_mode_check" CHECK ("occasion"."mode" IN ('FIXTURE','STAGING','LIVE'));--> statement-breakpoint
ALTER TABLE "occasion" ADD CONSTRAINT "occasion_state_check" CHECK ("occasion"."state" IN ('COLLECTING','READY_TO_PLAN','PLAN_PROPOSED','READY_SIM','SIMULATED','NEEDS_EVIDENCE','UNRESOLVED','STALE'));--> statement-breakpoint
ALTER TABLE "occasion" ADD CONSTRAINT "occasion_rev_check" CHECK ("occasion"."rev" BETWEEN 1 AND 9007199254740991);--> statement-breakpoint
ALTER TABLE "occasion" ADD CONSTRAINT "occasion_expires_at_check" CHECK ("occasion"."expires_at" > "occasion"."created_at" AND "occasion"."expires_at" <= "occasion"."created_at" + interval '24 hours');--> statement-breakpoint
ALTER TABLE "plan" ADD CONSTRAINT "plan_rev_check" CHECK ("plan"."rev" > 0);--> statement-breakpoint
ALTER TABLE "plan" ADD CONSTRAINT "plan_shared_object_check" CHECK (jsonb_typeof("plan"."shared_plan_json") = 'object');--> statement-breakpoint
ALTER TABLE "plan" ADD CONSTRAINT "plan_hmac_len_check" CHECK (octet_length("plan"."internal_hmac") = 32);--> statement-breakpoint
ALTER TABLE "plan" ADD CONSTRAINT "plan_state_check" CHECK ("plan"."state" IN ('ACTIVE','SUPERSEDED'));--> statement-breakpoint
ALTER TABLE "private_input" ADD CONSTRAINT "private_input_iv_len_check" CHECK (octet_length("private_input"."iv") = 12);--> statement-breakpoint
ALTER TABLE "private_input" ADD CONSTRAINT "private_input_auth_tag_len_check" CHECK (octet_length("private_input"."auth_tag") = 16);--> statement-breakpoint
ALTER TABLE "private_input" ADD CONSTRAINT "private_input_version_check" CHECK ("private_input"."input_version" > 0);--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_token_hash_len_check" CHECK (octet_length("session"."token_hash") = 32);--> statement-breakpoint
ALTER TABLE "sim_receipt" ADD CONSTRAINT "sim_receipt_rev_check" CHECK ("sim_receipt"."rev" > 0);--> statement-breakpoint
ALTER TABLE "sim_receipt" ADD CONSTRAINT "sim_receipt_reference_prefix_check" CHECK ("sim_receipt"."reference" LIKE 'SIM-%');--> statement-breakpoint
ALTER TABLE "sim_receipt" ADD CONSTRAINT "sim_receipt_summary_object_check" CHECK (jsonb_typeof("sim_receipt"."public_summary_json") = 'object');--> statement-breakpoint
ALTER TABLE "solve_run" ADD CONSTRAINT "solve_run_rev_check" CHECK ("solve_run"."snapshot_rev" > 0);--> statement-breakpoint
ALTER TABLE "solve_run" ADD CONSTRAINT "solve_run_fingerprint_len_check" CHECK (octet_length("solve_run"."fingerprint") = 32);--> statement-breakpoint
ALTER TABLE "solve_run" ADD CONSTRAINT "solve_run_status_check" CHECK ("solve_run"."status" IN ('PENDING','SETTLED','FAILED'));--> statement-breakpoint
ALTER TABLE "solve_run" ADD CONSTRAINT "solve_run_summary_object_check" CHECK ("solve_run"."summary_json" IS NULL OR jsonb_typeof("solve_run"."summary_json") = 'object');--> statement-breakpoint
ALTER TABLE "occasion" ADD CONSTRAINT "occasion_batch_scope" FOREIGN KEY ("id","batch_id") REFERENCES "public"."fact_batch"("occasion_id","id") ON DELETE no action ON UPDATE no action DEFERRABLE INITIALLY DEFERRED;--> statement-breakpoint
ALTER TABLE "occasion" ADD CONSTRAINT "occasion_plan_scope" FOREIGN KEY ("id","current_plan_id") REFERENCES "public"."plan"("occasion_id","id") ON DELETE no action ON UPDATE no action DEFERRABLE INITIALLY DEFERRED;
