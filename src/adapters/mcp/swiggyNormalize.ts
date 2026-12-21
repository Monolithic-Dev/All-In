/**
 * @file Normalizes Swiggy Dineout MCP tool payloads into a unified venue,
 * menu, image, and INR price model matching how Swiggy renders restaurants.
 */

export interface NormalizedMenuItem {
  id: string;
  name: string;
  pricePaise: number;
  dietaryTags: string[];
  popular?: boolean;
  imageUrl?: string;
}

export interface NormalizedRestaurant {
  id: string;
  name: string;
  cuisine: string[];
  locality: string;
  area: string;
  rating: number;
  costForTwoPaise: number;
  costForTwoLabel: string;
  imageUrl?: string;
  distanceKm: number;
  vegOnly?: boolean;
  offerLabel?: string;
  menu?: NormalizedMenuItem[];
}

const SWIGGY_CDN_PREFIX = "https://media-assets.swiggy.com/swiggy/image/upload/fl_lossy,f_auto,q_auto,w_660/";

export function resolveSwiggyImage(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) return trimmed;
  return `${SWIGGY_CDN_PREFIX}${trimmed.replace(/^\/+/, "")}`;
}

export function parseRupeesToPaise(raw: unknown, fallbackRupees = 800): number {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
    // Values >= 10000 are assumed already in paise when named *Paise; otherwise rupees.
    return Math.round(raw * 100);
  }
  if (typeof raw === "string") {
    const match = raw.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
    if (match?.[1]) {
      const value = Number(match[1]);
      if (Number.isFinite(value) && value > 0) return Math.round(value * 100);
    }
  }
  return Math.round(fallbackRupees * 100);
}

function parseDistanceKm(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.round(raw * 10) / 10;
  if (typeof raw === "string") {
    const match = raw.match(/(\d+(?:\.\d+)?)/);
    if (match?.[1]) return Math.round(Number(match[1]) * 10) / 10;
  }
  return 1.2;
}

function parseRating(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.round(raw * 10) / 10;
  if (typeof raw === "string") {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed * 10) / 10;
  }
  if (raw && typeof raw === "object") {
    const nested = (raw as { value?: unknown; avgRating?: unknown; rating?: unknown });
    return parseRating(nested.value ?? nested.avgRating ?? nested.rating);
  }
  return 4.3;
}

function parseOfferLabel(item: Record<string, unknown>): string | undefined {
  if (typeof item.offerLabel === "string" && item.offerLabel.trim()) return item.offerLabel.trim();
  const offer = item.offer ?? item.aggregatedDiscountInfoV3 ?? item.discount;
  if (typeof offer === "string" && offer.trim()) return offer.trim();
  if (offer && typeof offer === "object") {
    const o = offer as { header?: unknown; subHeader?: unknown; title?: unknown };
    const text = [o.header ?? o.title, o.subHeader].filter((v) => typeof v === "string" && v.trim()).join(" ");
    if (text) return text;
  }
  return undefined;
}

function normalizeMenuItem(raw: unknown, index: number): NormalizedMenuItem | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const name = String(item.name ?? item.mealName ?? "").trim();
  if (!name) return null;
  const pricePaise =
    typeof item.pricePaise === "number" && Number.isFinite(item.pricePaise)
      ? Math.round(item.pricePaise)
      : typeof item.defaultPrice === "number"
        ? Math.round(item.defaultPrice)
        : parseRupeesToPaise(item.price ?? item.basePrice, 280);
  const rawTags = Array.isArray(item.dietaryTags) ? item.dietaryTags.map(String) : [];
  const isVeg = item.isVeg === true || item.veg === true || rawTags.some((t) => t.toLowerCase() === "veg");
  const dietaryTags = rawTags.length > 0 ? rawTags : [isVeg ? "veg" : "non-veg"];
  const imageUrl = resolveSwiggyImage(item.imageUrl ?? item.imageId ?? item.cloudinaryImageId);
  return {
    id: String(item.id ?? item.mealId ?? `item-${index}`),
    name,
    pricePaise,
    dietaryTags,
    ...(item.popular === true || item.isBestseller === true ? { popular: true } : {}),
    ...(imageUrl ? { imageUrl } : {}),
  };
}

export function normalizeSwiggyRestaurant(raw: unknown, index = 0): NormalizedRestaurant | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const name = String(item.name ?? item.restaurantName ?? "").trim();
  if (!name) return null;

  const costForTwoPaise =
    typeof item.costForTwoPaise === "number" && Number.isFinite(item.costForTwoPaise)
      ? Math.round(item.costForTwoPaise)
      : parseRupeesToPaise(item.costForTwo ?? item.costForTwoMessage, 800);

  const cuisine = Array.isArray(item.cuisines)
    ? item.cuisines.map(String).filter(Boolean)
    : Array.isArray(item.cuisine)
      ? item.cuisine.map(String).filter(Boolean)
      : typeof item.cuisine === "string"
        ? item.cuisine.split(",").map((c) => c.trim()).filter(Boolean)
        : ["Dining"];

  const imageUrl = resolveSwiggyImage(
    item.imageUrl ?? item.image ?? item.cloudinaryImageId ?? item.mediaId,
  );

  const rawMenu = Array.isArray(item.menu)
    ? item.menu
    : Array.isArray(item.popularItems)
      ? item.popularItems
      : Array.isArray(item.dishes)
        ? item.dishes
        : [];
  const menu = rawMenu
    .map((m, idx) => normalizeMenuItem(m, idx))
    .filter((m): m is NormalizedMenuItem => Boolean(m));

  const offerLabel = parseOfferLabel(item);

  return {
    id: String(item.id ?? item.restaurantId ?? `swiggy-${index}`),
    name,
    cuisine,
    locality: String(item.locality ?? item.neighborhood ?? item.area ?? "Nearby").trim(),
    area: String(item.area ?? item.city ?? "").trim(),
    rating: parseRating(item.rating ?? item.avgRating),
    costForTwoPaise,
    costForTwoLabel: `₹${Math.round(costForTwoPaise / 100).toLocaleString("en-IN")} for two`,
    ...(imageUrl ? { imageUrl } : {}),
    distanceKm: parseDistanceKm(item.distanceKm ?? item.distance ?? item.sla),
    ...(item.vegOnly === true || item.pureVeg === true || item.veg === true ? { vegOnly: true } : {}),
    ...(offerLabel ? { offerLabel } : {}),
    ...(menu.length > 0 ? { menu } : {}),
  };
}

export function extractSwiggyRestaurants(payload: unknown): NormalizedRestaurant[] {
  if (!payload || typeof payload !== "object") return [];
  const root = payload as Record<string, unknown>;
  const structured = root.structuredContent ?? root;
  const structuredRecord =
    structured && typeof structured === "object" && !Array.isArray(structured)
      ? (structured as Record<string, unknown>)
      : undefined;
  const data =
    structuredRecord?.data && typeof structuredRecord.data === "object" && !Array.isArray(structuredRecord.data)
      ? (structuredRecord.data as Record<string, unknown>)
      : structuredRecord;
  const list =
    (Array.isArray(structured) ? structured : null) ??
    (Array.isArray(data?.restaurants) ? data.restaurants : null) ??
    (Array.isArray(structuredRecord?.restaurants) ? structuredRecord.restaurants : null) ??
    (Array.isArray(root.restaurants) ? root.restaurants : null) ??
    (Array.isArray(data?.venues) ? data.venues : null) ??
    (Array.isArray(data?.items) ? data.items : null) ??
    [];
  return list
    .map((item, idx) => normalizeSwiggyRestaurant(item, idx))
    .filter((item): item is NormalizedRestaurant => Boolean(item));
}
