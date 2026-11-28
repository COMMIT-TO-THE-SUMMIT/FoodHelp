import type {
  AllergenType,
  ClaimStatus,
  DietaryType,
  FoodStatus,
  StorageType,
} from "@/types";

export const DIETARY_TYPES: readonly DietaryType[] = [
  "Pure Veg",
  "Non-Veg",
  "Vegan",
  "Halal",
] as const;

export const STORAGE_TYPES: readonly StorageType[] = [
  "Hot",
  "Refrigerated",
  "Room Temp",
] as const;

export const ALLERGEN_TYPES: readonly AllergenType[] = [
  "Nuts",
  "Dairy",
  "Gluten",
  "Soy",
  "Eggs",
] as const;

export const DIETARY_BADGE_CLASSES: Record<DietaryType, string> = {
  "Pure Veg": "bg-emerald-50 text-emerald-700 border-emerald-200",
  Vegan: "bg-lime-50 text-lime-800 border-lime-200",
  Halal: "bg-sky-50 text-sky-700 border-sky-200",
  "Non-Veg": "bg-rose-50 text-rose-700 border-rose-200",
};

export const STORAGE_BADGE_CLASSES: Record<StorageType, string> = {
  Hot: "bg-orange-50 text-orange-700 border-orange-200",
  Refrigerated: "bg-cyan-50 text-cyan-700 border-cyan-200",
  "Room Temp": "bg-stone-100 text-stone-700 border-stone-200",
};

export const FOOD_STATUS_TEXT_CLASSES: Record<FoodStatus | ClaimStatus, string> = {
  available: "text-green-600",
  claimed: "text-yellow-600",
  collected: "text-gray-500",
  expired: "text-red-600",
};

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

export function isDietaryType(val: string): val is DietaryType {
  return (DIETARY_TYPES as readonly string[]).includes(val);
}

export function isStorageType(val: string): val is StorageType {
  return (STORAGE_TYPES as readonly string[]).includes(val);
}

export function normalizeAllergens(input: unknown): AllergenType[] {
  let raw: string[] = [];
  if (Array.isArray(input)) {
    raw = input.map(String);
  } else if (typeof input === "string" && input.trim()) {
    try {
      const parsed = JSON.parse(input);
      if (Array.isArray(parsed)) {
        raw = parsed.map(String);
      } else {
        raw = input.split(",").map((s) => s.trim());
      }
    } catch {
      raw = input.split(",").map((s) => s.trim());
    }
  }

  const validSet = new Set<string>(ALLERGEN_TYPES);
  const deduped = new Set<AllergenType>();
  for (const item of raw) {
    if (validSet.has(item)) {
      deduped.add(item as AllergenType);
    }
  }
  return Array.from(deduped);
}

export function formatISTDateTime(iso?: string | null): string {
  if (!iso) return "Not specified";
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function validateClientImageFile(file: File): string | null {
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return "Only JPG, PNG, or WebP images are allowed";
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Image must be 5 MB or smaller";
  }
  return null;
}
