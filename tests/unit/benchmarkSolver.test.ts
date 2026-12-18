import { describe, expect, it } from "vitest";
import { summarizeDurations } from "@/../scripts/benchmark-solver";

describe("solver benchmark reporting", () => {
  it("reports median and p95 deterministically", () => {
    expect(summarizeDurations([5, 1, 3, 9, 7])).toEqual({ medianMs: 5, p95Ms: 9, samples: 5 });
  });
});
