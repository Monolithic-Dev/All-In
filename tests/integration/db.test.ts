import { describe, it, expect, afterAll } from "vitest";
import { checkDbHealth, closeDb, getDbClient } from "@/server/db";

describe("Database Connectivity & Timeouts", () => {
  afterAll(async () => {
    await closeDb();
  });

  it("connects to PostgreSQL and executes SELECT 1", async () => {
    const ok = await checkDbHealth();
    expect(ok).toBe(true);
  });

  it("enforces 2s lock_timeout and 5s statement_timeout on DB sessions", async () => {
    const client = getDbClient();
    const lockRows = await client<{ lock_timeout: string }[]>`SHOW lock_timeout`;
    const stmtRows = await client<{ statement_timeout: string }[]>`SHOW statement_timeout`;

    expect(lockRows[0]?.lock_timeout).toBe("2s");
    expect(stmtRows[0]?.statement_timeout).toBe("5s");
  });
});
