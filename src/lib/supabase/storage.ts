import { getSupabaseAdmin, isServerSupabaseConfigured } from "./server";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return "Only JPG, PNG, and WebP images are allowed.";
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return "Image size must be 5 MB or less.";
  }
  return null;
}

export async function uploadImageToStorage(
  file: File,
  bucket: "food-images" | "avatars",
  folderPrefix: string
): Promise<{ url: string; path: string }> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const safeExt = ["jpg", "jpeg", "png", "webp"].includes(ext) ? ext : "jpg";
  const objectPath = `${folderPrefix}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}.${safeExt}`;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // If Supabase is not configured in local demo fallback, return a data URI
  if (!isServerSupabaseConfigured()) {
    const base64 = buffer.toString("base64");
    return {
      url: `data:${file.type};base64,${base64}`,
      path: objectPath,
    };
  }

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.storage
    .from(bucket)
    .upload(objectPath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  return {
    url: data.publicUrl,
    path: objectPath,
  };
}

export async function deleteImageFromStorage(
  bucket: "food-images" | "avatars",
  path: string | null | undefined
): Promise<void> {
  if (!path || !isServerSupabaseConfigured()) return;
  try {
    const supabase = getSupabaseAdmin();
    await supabase.storage.from(bucket).remove([path]);
  } catch (err) {
    console.warn("Failed to remove old image from storage:", err);
  }
}
