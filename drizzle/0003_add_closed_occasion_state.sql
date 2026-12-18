ALTER TABLE "occasion" DROP CONSTRAINT IF EXISTS "occasion_state_check";--> statement-breakpoint
ALTER TABLE "occasion" ADD CONSTRAINT "occasion_state_check" CHECK ("occasion"."state" IN ('COLLECTING','READY_TO_PLAN','PLAN_PROPOSED','READY_SIM','SIMULATED','NEEDS_EVIDENCE','UNRESOLVED','STALE','CLOSED'));--> statement-breakpoint
