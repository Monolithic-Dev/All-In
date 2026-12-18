import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { getTableConfig } from "drizzle-orm/pg-core";
import {
  approval,
  assignment,
  fact,
  factBatch,
  idempotency,
  invite,
  member,
  occasion,
  plan,
  privateInput,
  session,
  simReceipt,
  solveRun,
} from "@/server/db/schema";

describe("Drizzle Schema Contract Alignment (Slice 00.2)", () => {
  it("declares member_one_active_host partial unique index on member", () => {
    const cfg = getTableConfig(member);
    const idx = cfg.indexes.find(
      (i) => i.config.name === "member_one_active_host",
    );

    expect(idx).toBeDefined();
    expect(idx?.config.unique).toBe(true);
    expect(idx?.config.where).toBeDefined();
  });

  it("declares plan_one_active partial unique index on plan", () => {
    const cfg = getTableConfig(plan);
    const idx = cfg.indexes.find((i) => i.config.name === "plan_one_active");

    expect(idx).toBeDefined();
    expect(idx?.config.unique).toBe(true);
    expect(idx?.config.where).toBeDefined();
  });

  it("declares CHECK constraints on occasion matching schema_reference.sql", () => {
    const cfg = getTableConfig(occasion);
    const names = cfg.checks.map((c) => c.name);

    expect(names).toEqual(
      expect.arrayContaining([
        "occasion_target_size_check",
        "occasion_approved_context_check",
        "occasion_mode_check",
        "occasion_state_check",
        "occasion_rev_check",
        "occasion_expires_at_check",
      ]),
    );
  });

  it("declares cryptographic byte-length, enum, and format CHECK constraints across core tables", () => {
    expect(getTableConfig(member).checks.map((c) => c.name)).toEqual(
      expect.arrayContaining(["member_role_check", "member_status_check"]),
    );
    expect(getTableConfig(invite).checks.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        "invite_token_hash_len_check",
        "invite_expires_at_check",
      ]),
    );
    expect(getTableConfig(session).checks.map((c) => c.name)).toContain(
      "session_token_hash_len_check",
    );
    expect(getTableConfig(privateInput).checks.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        "private_input_iv_len_check",
        "private_input_auth_tag_len_check",
        "private_input_version_check",
      ]),
    );
    expect(getTableConfig(factBatch).checks.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        "fact_batch_rev_check",
        "fact_batch_mode_check",
        "fact_batch_source_set_check",
        "fact_batch_hash_len_check",
        "fact_batch_expires_at_check",
      ]),
    );
    expect(getTableConfig(fact).checks.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        "fact_category_check",
        "fact_provenance_check",
        "fact_payload_object_check",
        "fact_expires_at_check",
      ]),
    );
    expect(getTableConfig(solveRun).checks.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        "solve_run_rev_check",
        "solve_run_fingerprint_len_check",
        "solve_run_status_check",
        "solve_run_summary_object_check",
      ]),
    );
    expect(getTableConfig(plan).checks.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        "plan_rev_check",
        "plan_shared_object_check",
        "plan_hmac_len_check",
        "plan_state_check",
      ]),
    );
    expect(getTableConfig(assignment).checks.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        "assignment_iv_len_check",
        "assignment_auth_tag_len_check",
      ]),
    );
    expect(getTableConfig(approval).checks.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        "approval_rev_check",
        "approval_decision_check",
      ]),
    );
    expect(getTableConfig(simReceipt).checks.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        "sim_receipt_rev_check",
        "sim_receipt_reference_prefix_check",
        "sim_receipt_summary_object_check",
      ]),
    );
    expect(getTableConfig(idempotency).checks.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        "idempotency_key_hash_len_check",
        "idempotency_action_check",
        "idempotency_digest_len_check",
      ]),
    );
  });

  it("registers migration 0002 in drizzle journal with partial indexes, CHECKs, and deferrable scoped FKs", () => {
    const drizzleDir = path.resolve(process.cwd(), "drizzle");
    const journal = JSON.parse(
      fs.readFileSync(path.join(drizzleDir, "meta", "_journal.json"), "utf8"),
    ) as { entries: Array<{ idx: number; tag: string }> };

    expect(journal.entries.length).toBeGreaterThanOrEqual(3);

    const migrationFiles = journal.entries.map((entry) =>
      fs.readFileSync(path.join(drizzleDir, `${entry.tag}.sql`), "utf8"),
    );
    const allSql = migrationFiles.join("\n");

    expect(allSql).toContain("member_one_active_host");
    expect(allSql).toContain("plan_one_active");
    expect(allSql).toContain("occasion_batch_scope");
    expect(allSql).toContain("occasion_plan_scope");
    expect(allSql).toMatch(/DEFERRABLE INITIALLY DEFERRED/i);
    expect(allSql).toContain("SIM-%");
  });
});
