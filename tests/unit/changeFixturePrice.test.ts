import { describe, expect, it } from "vitest";
import { assertFixturePriceChangeAllowed, changeMenuPrice } from "@/../scripts/change-fixture-price";

describe("fixture price-change rehearsal", () => {
  it("is restricted to FIXTURE mode", () => {
    expect(() => assertFixturePriceChangeAllowed("LIVE")).toThrow(/FIXTURE/);
    expect(() => assertFixturePriceChangeAllowed("FIXTURE")).not.toThrow();
  });

  it("changes only the selected menu fact", () => {
    const payload = { venueId: "a", mealPaise: 23_900, venueName: "Bistro A" };
    expect(changeMenuPrice(payload, "a", 25_900)).toEqual({ ...payload, mealPaise: 25_900 });
    expect(changeMenuPrice(payload, "b", 25_900)).toBe(payload);
  });
});
