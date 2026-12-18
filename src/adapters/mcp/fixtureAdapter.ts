import type { EvidenceFactInput } from "@/domains/planning/solver";

export interface McpAdapterCapabilities {
  readonly mode: "FIXTURE";
  readonly allowExternalWrites: false;
  readonly allowedTools: readonly [
    "search_restaurants_dineout",
    "get_restaurant_details",
    "get_available_slots",
  ];
}

export const FIXTURE_MCP_CAPABILITIES: McpAdapterCapabilities = {
  mode: "FIXTURE",
  allowExternalWrites: false,
  allowedTools: [
    "search_restaurants_dineout",
    "get_restaurant_details",
    "get_available_slots",
  ],
};

export interface FixtureRestaurant {
  id: string;
  name: string;
  cuisine: string[];
  locality: string;
  area: string;
  rating: number;
  costForTwoPaise: number;
  imageUrl: string;
  distanceKm: number;
}

const FIXTURE_RESTAURANT: FixtureRestaurant = {
  id: "venue-fixture-1",
  name: "Green Bowl Kitchen (Fixture)",
  cuisine: ["Healthy", "North Indian"],
  locality: "Indiranagar",
  area: "Bengaluru",
  rating: 4.4,
  costForTwoPaise: 76000,
  imageUrl: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=900",
  distanceKm: 1.2,
};

export function searchFixtureRestaurants(area: string, query = "") {
  const haystack = `${FIXTURE_RESTAURANT.name} ${FIXTURE_RESTAURANT.area} ${FIXTURE_RESTAURANT.locality} ${FIXTURE_RESTAURANT.cuisine.join(" ")}`.toLowerCase();
  const matches = `${area} ${query}`.toLowerCase().split(/\s+/).every((term) =>
    !term || haystack.includes(term) || term === "bengaluru",
  );
  return matches ? [FIXTURE_RESTAURANT] : [];
}

export function getFixtureRestaurantDetails(id: string) {
  return id === FIXTURE_RESTAURANT.id ? FIXTURE_RESTAURANT : null;
}

export function getFixtureRestaurantSlots(id: string, startIso: string, endIso: string) {
  if (id !== FIXTURE_RESTAURANT.id) return null;
  return {
    restaurantId: id,
    slots: [{ startIso, endIso, capacityConfirmed: false }],
  };
}

export function fetchFixtureEvidenceBundle(
  areaLabel: string,
  slotStartIso: string,
  slotEndIso: string,
): EvidenceFactInput[] {
  return [
    {
      id: "mcp-fixture-menu-1",
      category: "MENU",
      evidenceRef: `fixture:mcp:${areaLabel.toLowerCase().replace(/\s+/g, "-")}:bowl`,
      payload: {
        venueId: "venue-fixture-1",
        venueName: "Green Bowl Kitchen (Fixture)",
        mealId: "meal-veg-1",
        mealName: "Harvest Grain Bowl",
        basePricePaise: 38000,
        dietaryTags: ["veg"],
      },
    },
    {
      id: "mcp-fixture-charge-1",
      category: "CHARGE",
      evidenceRef: "fixture:mcp:charge:1",
      payload: { compulsoryFeePaise: 4000 },
    },
    {
      id: "mcp-fixture-slot-1",
      category: "SLOT",
      evidenceRef: "fixture:mcp:slot:1",
      payload: { slotStartIso, slotEndIso },
    },
    {
      id: "mcp-fixture-cap-1",
      category: "CAPACITY",
      evidenceRef: "fixture:mcp:cap:1",
      payload: { maxCapacity: 8 },
    },
  ];
}
