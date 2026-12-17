import { describe, it, expect, afterAll } from "vitest";
import { checkDbHealth, closeDb } from "@/server/db";

describe("Database Connectivity", () => {
  afterAll(async () => {
    await closeDb();
  });

  it("connects to PostgreSQL and executes SELECT 1", async () => {
    const ok = await checkDbHealth();
    expect(ok).toBe(true);
  });
});
