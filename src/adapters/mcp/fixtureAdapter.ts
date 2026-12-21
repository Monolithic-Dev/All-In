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

export interface FixtureMenuItem {
  id: string;
  name: string;
  pricePaise: number;
  dietaryTags: string[];
  popular?: boolean;
}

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
  vegOnly?: boolean;
  offerLabel?: string;
  menu?: FixtureMenuItem[];
}

const FIXTURE_RESTAURANTS: FixtureRestaurant[] = [
  {
    id: "venue-fixture-1",
    name: "Green Bowl Kitchen (Fixture)",
    cuisine: ["Healthy", "North Indian"],
    locality: "Indiranagar",
    area: "Bengaluru",
    rating: 4.4,
    costForTwoPaise: 76000,
    imageUrl: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=900",
    distanceKm: 1.2,
    vegOnly: true,
    offerLabel: "15% off pre-book",
    menu: [
      { id: "meal-veg-1", name: "Harvest Grain Bowl", pricePaise: 38000, dietaryTags: ["veg", "high-protein"], popular: true },
      { id: "meal-veg-2", name: "Roasted Paneer Tikka Wrap", pricePaise: 32000, dietaryTags: ["veg"] },
      { id: "meal-veg-3", name: "Smoked Millet Khichdi", pricePaise: 29000, dietaryTags: ["veg", "gluten-free"] },
    ],
  },
  {
    id: "venue-fixture-2",
    name: "Copper Handi Bistro",
    cuisine: ["North Indian", "Mughlai"],
    locality: "Indiranagar",
    area: "Bengaluru",
    rating: 4.6,
    costForTwoPaise: 110000,
    imageUrl: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=900",
    distanceKm: 0.9,
    offerLabel: "Flat ₹200 off above ₹1200",
    menu: [
      { id: "meal-chb-1", name: "Dal Makhani & Garlic Naan", pricePaise: 46000, dietaryTags: ["veg"], popular: true },
      { id: "meal-chb-2", name: "Awadhi Murgh Biryani", pricePaise: 54000, dietaryTags: ["non-veg"], popular: true },
      { id: "meal-chb-3", name: "Subz Galouti Kebab", pricePaise: 39000, dietaryTags: ["veg"] },
    ],
  },
  {
    id: "venue-fixture-3",
    name: "Filter Kaapi & Dosa House",
    cuisine: ["South Indian", "Cafe"],
    locality: "Indiranagar",
    area: "Bengaluru",
    rating: 4.5,
    costForTwoPaise: 48000,
    imageUrl: "https://images.unsplash.com/photo-1630383249896-424e482df921?w=900",
    distanceKm: 0.6,
    vegOnly: true,
    offerLabel: "Pure Veg · Fast Seating",
    menu: [
      { id: "meal-fkd-1", name: "Ghee Podi Masala Dosa", pricePaise: 19000, dietaryTags: ["veg", "gluten-free"], popular: true },
      { id: "meal-fkd-2", name: "Thatte Idli Duo", pricePaise: 14000, dietaryTags: ["veg", "vegan"] },
      { id: "meal-fkd-3", name: "Degree Filter Coffee", pricePaise: 9000, dietaryTags: ["veg"] },
    ],
  },
  {
    id: "venue-fixture-4",
    name: "Trattoria Via 100",
    cuisine: ["Italian", "Continental"],
    locality: "Indiranagar",
    area: "Bengaluru",
    rating: 4.3,
    costForTwoPaise: 140000,
    imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=900",
    distanceKm: 1.5,
    offerLabel: "20% off Dineout Pay",
    menu: [
      { id: "meal-tv-1", name: "Wood-Fired Margherita", pricePaise: 52000, dietaryTags: ["veg"], popular: true },
      { id: "meal-tv-2", name: "Truffle Mushroom Risotto", pricePaise: 62000, dietaryTags: ["veg"] },
      { id: "meal-tv-3", name: "Classic Tiramisu", pricePaise: 34000, dietaryTags: ["veg"] },
    ],
  },
  {
    id: "venue-fixture-5",
    name: "Wok & Bamboo Room",
    cuisine: ["Pan-Asian", "Thai"],
    locality: "Koramangala",
    area: "Bengaluru",
    rating: 4.5,
    costForTwoPaise: 125000,
    imageUrl: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=900",
    distanceKm: 2.1,
    offerLabel: "Complimentary Dim Sum",
    menu: [
      { id: "meal-wb-1", name: "Burnt Garlic Veg Ramen", pricePaise: 48000, dietaryTags: ["veg", "vegan"], popular: true },
      { id: "meal-wb-2", name: "Thai Green Curry & Rice", pricePaise: 56000, dietaryTags: ["veg", "gluten-free"] },
      { id: "meal-wb-3", name: "Crystal Dumplings (6 pcs)", pricePaise: 36000, dietaryTags: ["veg"] },
    ],
  },
  {
    id: "venue-fixture-6",
    name: "Roastery Courtyard",
    cuisine: ["Cafe", "Healthy", "Desserts"],
    locality: "Indiranagar",
    area: "Bengaluru",
    rating: 4.7,
    costForTwoPaise: 85000,
    imageUrl: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=900",
    distanceKm: 0.8,
    offerLabel: "Group-friendly seating",
    menu: [
      { id: "meal-rc-1", name: "Avocado Sourdough Toast", pricePaise: 36000, dietaryTags: ["veg", "vegan"], popular: true },
      { id: "meal-rc-2", name: "Cold Brew Tonic", pricePaise: 24000, dietaryTags: ["veg", "vegan"] },
      { id: "meal-rc-3", name: "Basque Burnt Cheesecake", pricePaise: 39000, dietaryTags: ["veg"] },
    ],
  },
];

export function searchFixtureRestaurants(area: string, query = "") {
  const queryTerms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => Boolean(term) && term !== "restaurant" && term !== "restaurants");
  const areaTerm = area.toLowerCase().trim();
  const isDefaultCity = !areaTerm || areaTerm.includes("bengaluru") || areaTerm.includes("bangalore");

  return FIXTURE_RESTAURANTS.filter((restaurant) => {
    const menuText = (restaurant.menu ?? []).map((item) => item.name).join(" ");
    const haystack = `${restaurant.name} ${restaurant.area} ${restaurant.locality} ${restaurant.cuisine.join(" ")} ${menuText}`.toLowerCase();
    const matchesArea = isDefaultCity || haystack.includes(areaTerm) || restaurant.locality.toLowerCase().includes(areaTerm);
    const matchesQuery = queryTerms.every((term) => haystack.includes(term));
    return (matchesArea || queryTerms.length > 0) && matchesQuery;
  });
}

export function getFixtureRestaurantDetails(id: string) {
  return FIXTURE_RESTAURANTS.find((restaurant) => restaurant.id === id) ?? null;
}

export function getFixtureRestaurantSlots(id: string, startIso: string, endIso: string) {
  if (!FIXTURE_RESTAURANTS.some((restaurant) => restaurant.id === id)) return null;
  const start = new Date(startIso);
  const slot2Start = new Date(start.getTime() + 30 * 60_000).toISOString();
  const slot2End = new Date(start.getTime() + 90 * 60_000).toISOString();
  return {
    restaurantId: id,
    slots: [
      { startIso, endIso, capacityConfirmed: false },
      { startIso: slot2Start, endIso: slot2End, capacityConfirmed: false },
    ],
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
