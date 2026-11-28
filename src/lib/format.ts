import type { FoodStatus } from "@/types";

export const FOOD_STATUS_TEXT_CLASSES: Record<FoodStatus, string> = {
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
