import { describe, expect, it } from "vitest";
import { assertOccasionActive } from "@/domains/occasions/lifecycle";

describe("occasion expiry boundary", () => {
  const now = new Date("2026-12-19T00:00:00.000Z");

  it("returns EXPIRED at and after the expiry timestamp", () => {
    expect(() => assertOccasionActive(new Date("2026-12-18T23:59:59.999Z"), now)).toThrow(/expired/i);
    expect(() => assertOccasionActive(new Date("2026-12-19T00:00:00.000Z"), now)).toThrow(/expired/i);
    expect(() => assertOccasionActive(new Date("2026-12-19T00:00:00.001Z"), now)).not.toThrow();
  });
});
