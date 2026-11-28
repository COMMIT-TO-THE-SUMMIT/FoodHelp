export interface GeoCoordinates {
  latitude: number;
  longitude: number;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const CACHE_TTL_MS = 60 * 60 * 1000;
const MIN_REQUEST_INTERVAL_MS = 1100;
const MAX_CACHE_ENTRIES = 200;
const NOMINATIM_BASE_URL = "https://nominatim.openstreetmap.org";
const NOMINATIM_USER_AGENT = "FoodHelp/1.0 (https://github.com/foodhelp; demo-app)";

const forwardCache = new Map<string, CacheEntry<GeoCoordinates | null>>();
const reverseCache = new Map<string, CacheEntry<string | null>>();

let lastRequestTime = 0;

async function throttleNominatimRequest(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < MIN_REQUEST_INTERVAL_MS) {
    await new Promise((resolve) =>
      setTimeout(resolve, MIN_REQUEST_INTERVAL_MS - elapsed)
    );
  }
  lastRequestTime = Date.now();
}

function setBoundedCache<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
  value: T
): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

/**
 * Forward geocodes an address to coordinates using OpenStreetMap Nominatim.
 * Includes in-memory caching and 1 req/sec throttling per Nominatim policy.
 */
export async function geocodeAddress(
  address: string
): Promise<GeoCoordinates | null> {
  const normalized = address.trim().toLowerCase();
  if (!normalized) return null;

  const cached = forwardCache.get(normalized);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  try {
    await throttleNominatimRequest();
    const url = `${NOMINATIM_BASE_URL}/search?q=${encodeURIComponent(
      address.trim()
    )}&format=jsonv2&limit=1`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": NOMINATIM_USER_AGENT,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return null;

    const results = (await res.json()) as Array<{ lat?: string; lon?: string }>;
    const first = results?.[0];
    if (!first?.lat || !first?.lon) {
      setBoundedCache(forwardCache, normalized, null);
      return null;
    }

    const latitude = parseFloat(first.lat);
    const longitude = parseFloat(first.lon);
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      return null;
    }

    const coords = { latitude, longitude };
    setBoundedCache(forwardCache, normalized, coords);
    return coords;
  } catch (err) {
    console.warn("Nominatim forward geocoding failed:", err);
    return null;
  }
}

/**
 * Reverse geocodes coordinates to a display address using OpenStreetMap Nominatim.
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<string | null> {
  const key = `${latitude.toFixed(5)},${longitude.toFixed(5)}`;
  const cached = reverseCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  try {
    await throttleNominatimRequest();
    const url = `${NOMINATIM_BASE_URL}/reverse?lat=${encodeURIComponent(
      latitude
    )}&lon=${encodeURIComponent(longitude)}&format=jsonv2`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": NOMINATIM_USER_AGENT,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) return null;

    const data = (await res.json()) as { display_name?: string };
    const displayName = data.display_name || null;
    setBoundedCache(reverseCache, key, displayName);
    return displayName;
  } catch (err) {
    console.warn("Nominatim reverse geocoding failed:", err);
    return null;
  }
}
