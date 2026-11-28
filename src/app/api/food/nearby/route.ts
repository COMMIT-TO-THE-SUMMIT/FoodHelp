import { NextRequest, NextResponse } from "next/server";
import {
  getDemoUserById,
  listDemoUsers,
  listNearbyFoodPosts,
} from "@/lib/demo/dataService";
import {
  isDietaryType,
  isStorageType,
  normalizeAllergens,
} from "@/lib/format";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const radiusParam = req.nextUrl.searchParams.get("radius_km");
    const radiusKm = Math.max(1, parseFloat(radiusParam || "5") || 5);
    const ngoId = req.nextUrl.searchParams.get("ngoId");
    const latParam = req.nextUrl.searchParams.get("lat");
    const lngParam = req.nextUrl.searchParams.get("lng");

    const dietaryParam = req.nextUrl.searchParams.get("dietary_type")?.trim();
    const storageParam = req.nextUrl.searchParams.get("storage_type")?.trim();
    const excludeParam =
      req.nextUrl.searchParams.get("exclude_allergens")?.trim() || "";

    const dietaryType =
      dietaryParam && isDietaryType(dietaryParam) ? dietaryParam : null;
    const storageType =
      storageParam && isStorageType(storageParam) ? storageParam : null;
    const excludeAllergens = normalizeAllergens(excludeParam);

    let lat = latParam ? parseFloat(latParam) : NaN;
    let lng = lngParam ? parseFloat(lngParam) : NaN;

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      let ngo = ngoId ? await getDemoUserById(ngoId) : null;
      if (!ngo || ngo.role !== "ngo") {
        const users = await listDemoUsers();
        ngo = users.find((u) => u.role === "ngo") ?? null;
      }
      if (!ngo) {
        return NextResponse.json(
          { success: false, message: "No demo NGO location found" },
          { status: 400 }
        );
      }
      lat = ngo.latitude;
      lng = ngo.longitude;
    }

    const foods = await listNearbyFoodPosts(lat, lng, radiusKm, {
      dietaryType,
      storageType,
      excludeAllergens,
    });
    return NextResponse.json({ success: true, foods });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : "Failed to fetch nearby foods",
      },
      { status: 500 }
    );
  }
}
