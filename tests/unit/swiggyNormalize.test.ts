import { describe, expect, it } from "vitest";
import {
  extractSwiggyRestaurants,
  normalizeSwiggyRestaurant,
  parseRupeesToPaise,
  resolveSwiggyImage,
} from "@/adapters/mcp/swiggyNormalize";

describe("swiggyNormalize", () => {
  it("resolves Swiggy cloudinary image IDs and preserves full URLs", () => {
    expect(resolveSwiggyImage("abc123/dish.jpg")).toBe(
      "https://media-assets.swiggy.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_660/abc123/dish.jpg",
    );
    expect(resolveSwiggyImage("https://cdn.example.com/photo.jpg")).toBe(
      "https://cdn.example.com/photo.jpg",
    );
    expect(resolveSwiggyImage("")).toBeUndefined();
  });

  it("parses INR strings and numbers into paise", () => {
    expect(parseRupeesToPaise("₹1,200 for two")).toBe(120000);
    expect(parseRupeesToPaise(850)).toBe(85000);
    expect(parseRupeesToPaise(undefined, 700)).toBe(70000);
  });

  it("normalizes nested Swiggy MCP structuredContent payloads", () => {
    const payload = {
      structuredContent: {
        data: {
          restaurants: [
            {
              restaurantId: "sw-42",
              name: "Spice Courtyard",
              cuisines: ["South Indian", "Biryani"],
              locality: "Gandhipuram",
              city: "Coimbatore",
              avgRating: "4.6",
              costForTwoMessage: "₹900 for two",
              cloudinaryImageId: "food/spice-courtyard.jpg",
              distance: "1.4 km",
              pureVeg: true,
              aggregatedDiscountInfoV3: { header: "20% OFF", subHeader: "UPTO ₹120" },
              menu: [
                { mealId: "m-1", name: "Ghee Roast Dosa", price: 180, isVeg: true, isBestseller: true },
              ],
            },
          ],
        },
      },
    };

    const list = extractSwiggyRestaurants(payload);
    expect(list).toHaveLength(1);
    const venue = list[0]!;
    expect(venue.id).toBe("sw-42");
    expect(venue.costForTwoPaise).toBe(90000);
    expect(venue.costForTwoLabel).toBe("₹900 for two");
    expect(venue.rating).toBe(4.6);
    expect(venue.distanceKm).toBe(1.4);
    expect(venue.vegOnly).toBe(true);
    expect(venue.offerLabel).toBe("20% OFF UPTO ₹120");
    expect(venue.imageUrl).toContain("media-assets.swiggy.com");
    expect(venue.menu?.[0]).toMatchObject({
      id: "m-1",
      name: "Ghee Roast Dosa",
      pricePaise: 18000,
      dietaryTags: ["veg"],
      popular: true,
    });
  });

  it("extracts restaurants when MCP text content is a bare JSON array", () => {
    expect(
      extractSwiggyRestaurants({
        structuredContent: [{ restaurantId: "sw-1", name: "Ettimadai Cafe" }],
      }),
    ).toMatchObject([{ id: "sw-1", name: "Ettimadai Cafe" }]);
  });

  it("returns null for invalid restaurant entries", () => {
    expect(normalizeSwiggyRestaurant(null)).toBeNull();
    expect(normalizeSwiggyRestaurant({})).toBeNull();
  });
});
