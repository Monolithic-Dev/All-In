import { describe, it, expect } from "vitest";
import {
  FIXTURE_MCP_CAPABILITIES,
  fetchFixtureEvidenceBundle,
} from "@/adapters/mcp/fixtureAdapter";

describe("Read-only MCP Fixture Adapter", () => {
  it("enforces read-only fixture capabilities with zero external writes", () => {
    expect(FIXTURE_MCP_CAPABILITIES.mode).toBe("FIXTURE");
    expect(FIXTURE_MCP_CAPABILITIES.allowExternalWrites).toBe(false);
  });

  it("returns deterministic evidence facts for solver consumption", () => {
    const start = new Date().toISOString();
    const end = new Date(Date.now() + 3600_000).toISOString();
    const facts = fetchFixtureEvidenceBundle("Indiranagar", start, end);
    expect(facts).toHaveLength(4);
    expect(facts.map((f) => f.category)).toEqual([
      "MENU",
      "CHARGE",
      "SLOT",
      "CAPACITY",
    ]);
  });
});
