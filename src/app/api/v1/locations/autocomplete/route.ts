import { enforceRateLimit, requestRateLimitKey } from "@/server/security/rateLimit";
import { errorResponse, getRequestId, jsonResponse } from "@/server/http/response";

export interface LocationSuggestion {
  id: string;
  label: string;
  secondary?: string;
  source: "google_places" | "photon" | "nominatim";
}

async function searchGooglePlaces(query: string, apiKey: string): Promise<LocationSuggestion[]> {
  const response = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
    },
    body: JSON.stringify({
      input: query,
      includedRegionCodes: ["in"],
      languageCode: "en",
    }),
    cache: "no-store",
  });
  if (!response.ok) return [];
  const data = (await response.json()) as {
    suggestions?: Array<{
      placePrediction?: {
        placeId?: string;
        text?: { text?: string };
        structuredFormat?: {
          mainText?: { text?: string };
          secondaryText?: { text?: string };
        };
      };
    }>;
  };
  const results: LocationSuggestion[] = [];
  for (const item of data.suggestions ?? []) {
    const pred = item.placePrediction;
    const main = pred?.structuredFormat?.mainText?.text ?? pred?.text?.text;
    if (!main) continue;
    const secondary = pred?.structuredFormat?.secondaryText?.text;
    results.push({
      id: pred?.placeId ?? main,
      label: secondary ? `${main}, ${secondary}` : main,
      ...(secondary ? { secondary } : {}),
      source: "google_places",
    });
    if (results.length >= 6) break;
  }
  return results;
}

async function searchPhoton(query: string): Promise<LocationSuggestion[]> {
  const response = await fetch(
    `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6&lang=en`,
    {
      headers: { Accept: "application/json", "User-Agent": "AllIn-GroupPlanner/0.1" },
      cache: "no-store",
    },
  );
  if (!response.ok) return [];
  const data = (await response.json()) as {
    features?: Array<{
      properties?: {
        osm_id?: number;
        name?: string;
        district?: string;
        city?: string;
        county?: string;
        state?: string;
        country?: string;
        countrycode?: string;
      };
    }>;
  };
  const features = data.features ?? [];
  const prioritized = [
    ...features.filter((f) => f.properties?.countrycode?.toUpperCase() === "IN"),
    ...features.filter((f) => f.properties?.countrycode?.toUpperCase() !== "IN"),
  ];
  const seen = new Set<string>();
  const results: LocationSuggestion[] = [];
  for (const feature of prioritized) {
    const p = feature.properties;
    if (!p?.name) continue;
    const secondaryParts = [p.district, p.city ?? p.county, p.state].filter(
      (part): part is string => Boolean(part) && part !== p.name,
    );
    const uniqueSecondary = Array.from(new Set(secondaryParts)).slice(0, 2);
    const label = uniqueSecondary.length ? `${p.name}, ${uniqueSecondary.join(", ")}` : p.name;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({
      id: `photon-${p.osm_id ?? key}`,
      label,
      secondary: uniqueSecondary.join(", ") || p.country,
      source: "photon",
    });
    if (results.length >= 6) break;
  }
  return results;
}

async function searchNominatim(query: string): Promise<LocationSuggestion[]> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=6&q=${encodeURIComponent(query)}`,
    {
      headers: { Accept: "application/json", "User-Agent": "AllIn-GroupPlanner/0.1" },
      cache: "no-store",
    },
  );
  if (!response.ok) return [];
  const rows = (await response.json()) as Array<{ place_id?: number; display_name?: string }>;
  const seen = new Set<string>();
  const results: LocationSuggestion[] = [];
  for (const row of rows) {
    if (!row.display_name) continue;
    const parts = row.display_name.split(",").map((part) => part.trim()).filter(Boolean);
    const label = parts.slice(0, 3).join(", ");
    const key = label.toLowerCase();
    if (!label || seen.has(key)) continue;
    seen.add(key);
    results.push({
      id: `nominatim-${row.place_id ?? key}`,
      label,
      secondary: parts.slice(1, 3).join(", ") || undefined,
      source: "nominatim",
    });
  }
  return results;
}

export async function GET(request: Request) {
  const requestId = getRequestId(request);
  try {
    enforceRateLimit(requestRateLimitKey(request, "locations-autocomplete"), 60, 60_000);
    const url = new URL(request.url);
    const query = url.searchParams.get("q")?.trim() ?? "";
    if (query.length < 2) {
      return jsonResponse({ suggestions: [], provider: process.env.GOOGLE_MAPS_API_KEY ? "google_places" : "photon" }, 200, requestId);
    }

    const googleKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
    if (googleKey) {
      const googleResults = await searchGooglePlaces(query, googleKey).catch(() => []);
      if (googleResults.length > 0) {
        return jsonResponse({ suggestions: googleResults, provider: "google_places" }, 200, requestId);
      }
    }

    const photonResults = await searchPhoton(query).catch(() => []);
    if (photonResults.length > 0) {
      return jsonResponse({ suggestions: photonResults, provider: "photon" }, 200, requestId);
    }

    const nominatimResults = await searchNominatim(query).catch(() => []);
    return jsonResponse({ suggestions: nominatimResults, provider: "nominatim" }, 200, requestId);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
