import { describe, expect, it } from "vitest";
import { formatDiscoveryInspectError } from "@/lib/discoveryError";

describe("formatDiscoveryInspectError", () => {
  it("turns browser fetch failures into actionable UI copy", () => {
    expect(formatDiscoveryInspectError(new TypeError("Failed to fetch"))).toBe(
      "Could not reach the discovery service. Check your connection and try again.",
    );
  });

  it("preserves meaningful application errors", () => {
    expect(formatDiscoveryInspectError(new Error("Venue not found."))).toBe("Venue not found.");
  });

  it("uses a safe fallback for unknown failures", () => {
    expect(formatDiscoveryInspectError({})).toBe("Could not inspect this venue. Try again.");
  });
});
