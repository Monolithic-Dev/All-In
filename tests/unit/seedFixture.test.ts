import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import {
  assertFixtureSeedAllowed,
  buildFixtureSeedData,
  loadCanonicalFixtureScenario,
} from "../../scripts/seed-fixture";

describe("Fixture Seed CLI (Slice 00.4)", () => {
  it("registers db:seed:fixture script in package.json", () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), "package.json"), "utf8"),
    ) as { scripts?: Record<string, string> };

    expect(pkg.scripts?.["db:seed:fixture"]).toBeDefined();
    expect(pkg.scripts?.["db:seed:fixture"]).toContain("scripts/seed-fixture.ts");
  });

  it("refuses fixture seeding when APP_MODE is not FIXTURE", () => {
    expect(() => assertFixtureSeedAllowed("LIVE")).toThrow(/FIXTURE/i);
    expect(() => assertFixtureSeedAllowed("STAGING")).toThrow(/FIXTURE/i);
    expect(() => assertFixtureSeedAllowed("FIXTURE")).not.toThrow();
  });

  it("loads canonical 6-member demo_scenario.json with Bistro A and Bistro B", () => {
    const scenario = loadCanonicalFixtureScenario();

    expect(scenario.mode).toBe("FIXTURE");
    expect(scenario.members).toHaveLength(6);
    expect(scenario.candidates.map((c) => c.venueId)).toEqual(
      expect.arrayContaining(["original", "a", "b"]),
    );
  });

  it("builds deterministic idempotent seed records with synthetic provenance", () => {
    const scenario = loadCanonicalFixtureScenario();
    const seedA = buildFixtureSeedData(scenario);
    const seedB = buildFixtureSeedData(scenario);

    expect(seedA.occasion.id).toBe(seedB.occasion.id);
    expect(seedA.occasion.mode).toBe("FIXTURE");
    expect(seedA.members).toHaveLength(6);
    expect(seedA.members[0]?.role).toBe("HOST");
    expect(seedA.facts.length).toBeGreaterThanOrEqual(6);
    expect(seedA.facts.every((f) => f.provenance === "FIXTURE")).toBe(true);
  });
});
