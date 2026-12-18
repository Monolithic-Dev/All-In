import { describe, expect, it } from "vitest";
import { isExpired } from "@/../scripts/purge-expired";

describe("expired occasion cleanup", () => {
  const now = new Date("2026-12-18T12:00:00.000Z");

  it("expires at or before the boundary", () => {
    expect(isExpired(new Date("2026-12-18T11:59:59.999Z"), now)).toBe(true);
    expect(isExpired(new Date("2026-12-18T12:00:00.000Z"), now)).toBe(true);
    expect(isExpired(new Date("2026-12-18T12:00:00.001Z"), now)).toBe(false);
  });
});
