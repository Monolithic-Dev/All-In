/**
 * @file Dynamic area-to-coordinate resolver for read-only restaurant discovery.
 * Uses Google Places API (New) when GOOGLE_MAPS_API_KEY is configured, falling
 * back to Photon (OpenStreetMap) and Nominatim with no hardcoded city list.
 */

export interface ResolvedCoordinates {
  latitude: number;
  longitude: number;
  label: string;
  provider: "google_places" | "photon" | "nominatim" | "fallback";
}

const DEFAULT_COORDS: ResolvedCoordinates = {
  latitude: 12.9716,
  longitude: 77.5946,
  label: "Bengaluru",
  provider: "fallback",
};

async function resolveWithGooglePlaces(area: string, apiKey: string): Promise<ResolvedCoordinates | null> {
  const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "places.location,places.formattedAddress,places.displayName",
    },
    body: JSON.stringify({
      textQuery: area,
      regionCode: "IN",
      languageCode: "en",
      maxResultCount: 1,
    }),
    cache: "no-store",
  });
  if (!response.ok) return null;
  const data = (await response.json()) as {
    places?: Array<{
      location?: { latitude?: number; longitude?: number };
      formattedAddress?: string;
      displayName?: { text?: string };
    }>;
  };
  const place = data.places?.[0];
  const lat = place?.location?.latitude;
  const lng = place?.location?.longitude;
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  return {
    latitude: lat,
    longitude: lng,
    label: place?.displayName?.text ?? place?.formattedAddress ?? area,
    provider: "google_places",
  };
}

async function resolveWithPhoton(area: string): Promise<ResolvedCoordinates | null> {
  const response = await fetch(
    `https://photon.komoot.io/api/?q=${encodeURIComponent(area)}&limit=1&lang=en`,
    {
      headers: { Accept: "application/json", "User-Agent": "AllIn-GroupPlanner/0.1" },
      cache: "no-store",
    },
  );
  if (!response.ok) return null;
  const data = (await response.json()) as {
    features?: Array<{
      geometry?: { coordinates?: [number, number] };
      properties?: { name?: string; city?: string };
    }>;
  };
  const feature = data.features?.[0];
  const coords = feature?.geometry?.coordinates;
  if (!coords || typeof coords[0] !== "number" || typeof coords[1] !== "number") return null;
  return {
    longitude: coords[0],
    latitude: coords[1],
    label: feature?.properties?.name ?? feature?.properties?.city ?? area,
    provider: "photon",
  };
}

async function resolveWithNominatim(area: string): Promise<ResolvedCoordinates | null> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=1&q=${encodeURIComponent(area)}`,
    {
      headers: { Accept: "application/json", "User-Agent": "AllIn-GroupPlanner/0.1" },
      cache: "no-store",
    },
  );
  if (!response.ok) return null;
  const rows = (await response.json()) as Array<{ lat?: string; lon?: string; display_name?: string }>;
  const row = rows[0];
  const lat = row?.lat ? Number(row.lat) : NaN;
  const lng = row?.lon ? Number(row.lon) : NaN;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    latitude: lat,
    longitude: lng,
    label: row?.display_name?.split(",")[0]?.trim() || area,
    provider: "nominatim",
  };
}

export async function resolveAreaCoordinates(area: string): Promise<ResolvedCoordinates> {
  const trimmed = area.trim();
  if (!trimmed) return DEFAULT_COORDS;

  const googleKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (googleKey) {
    const googleResult = await resolveWithGooglePlaces(trimmed, googleKey).catch(() => null);
    if (googleResult) return googleResult;
  }

  const photonResult = await resolveWithPhoton(trimmed).catch(() => null);
  if (photonResult) return photonResult;

  const nominatimResult = await resolveWithNominatim(trimmed).catch(() => null);
  if (nominatimResult) return nominatimResult;

  return DEFAULT_COORDS;
}
